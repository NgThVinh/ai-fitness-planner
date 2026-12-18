//! Only deployment configuration selects the key endpoint, never JWT headers.
use base64::{Engine, engine::general_purpose::URL_SAFE_NO_PAD};
use jsonwebtoken::DecodingKey;
use serde_json::Value;
use std::{
    collections::HashMap,
    time::{Duration, Instant},
};
use tokio::sync::Mutex;

#[derive(Default)]
struct Cache {
    keys: HashMap<String, DecodingKey>,
    fetched: Option<Instant>,
    attempted: Option<Instant>,
}
pub struct Remote {
    client: reqwest::Client,
    url: reqwest::Url,
    cache: Mutex<Cache>,
}
impl Remote {
    pub fn new(url: reqwest::Url) -> Result<Self, &'static str> {
        let client = reqwest::Client::builder()
            .redirect(reqwest::redirect::Policy::none())
            .connect_timeout(Duration::from_secs(3))
            .timeout(Duration::from_secs(5))
            .build()
            .map_err(|_| "AUTH_UNAVAILABLE")?;
        Ok(Self {
            client,
            url,
            cache: Mutex::new(Cache::default()),
        })
    }
    pub async fn key(&self, kid: &str) -> Result<DecodingKey, &'static str> {
        if kid.is_empty() || kid.len() > 128 {
            return Err("Invalid token");
        }
        let mut cache = self.cache.lock().await;
        let fresh = cache
            .fetched
            .is_some_and(|time| time.elapsed() < Duration::from_secs(600));
        if fresh {
            if let Some(key) = cache.keys.get(kid) {
                return Ok(key.clone());
            }
        }
        if cache
            .attempted
            .is_some_and(|time| time.elapsed() < Duration::from_secs(30))
        {
            return Err(if fresh {
                "Invalid token"
            } else {
                "AUTH_UNAVAILABLE"
            });
        }
        cache.attempted = Some(Instant::now());
        let mut response = self
            .client
            .get(self.url.clone())
            .send()
            .await
            .map_err(|_| "AUTH_UNAVAILABLE")?;
        if !response.status().is_success() {
            return Err("AUTH_UNAVAILABLE");
        }
        let mut bytes = vec![];
        while let Some(chunk) = response.chunk().await.map_err(|_| "AUTH_UNAVAILABLE")? {
            if bytes.len() + chunk.len() > 262144 {
                return Err("AUTH_UNAVAILABLE");
            }
            bytes.extend_from_slice(&chunk);
        }
        let keys = parse(&bytes)?;
        // Replace atomically only after validating the entire response.
        cache.keys = keys;
        cache.fetched = Some(Instant::now());
        cache.keys.get(kid).cloned().ok_or("Invalid token")
    }
}

fn parse(bytes: &[u8]) -> Result<HashMap<String, DecodingKey>, &'static str> {
    let value: Value = serde_json::from_slice(bytes).map_err(|_| "AUTH_UNAVAILABLE")?;
    let entries = value["keys"]
        .as_array()
        .filter(|keys| keys.len() <= 32)
        .ok_or("AUTH_UNAVAILABLE")?;
    let mut keys = HashMap::new();
    for entry in entries {
        if entry["kty"] != "RSA"
            || entry.get("alg").is_some_and(|alg| alg != "RS256")
            || entry.get("use").is_some_and(|u| u != "sig")
        {
            continue;
        }
        if entry.get("key_ops").is_some_and(|ops| {
            !ops.as_array()
                .is_some_and(|ops| ops.iter().any(|op| op == "verify"))
        }) {
            continue;
        }
        let kid = entry["kid"]
            .as_str()
            .filter(|s| !s.is_empty() && s.len() <= 128)
            .ok_or("AUTH_UNAVAILABLE")?;
        let n = entry["n"]
            .as_str()
            .filter(|s| s.len() >= 342 && s.len() <= 1366)
            .ok_or("AUTH_UNAVAILABLE")?;
        let modulus = URL_SAFE_NO_PAD.decode(n).map_err(|_| "AUTH_UNAVAILABLE")?;
        let first = modulus
            .iter()
            .position(|byte| *byte != 0)
            .ok_or("AUTH_UNAVAILABLE")?;
        let bits = (modulus.len() - first) * 8 - modulus[first].leading_zeros() as usize;
        if bits < 2048 || bits > 8192 {
            return Err("AUTH_UNAVAILABLE");
        }
        let e = entry["e"].as_str().ok_or("AUTH_UNAVAILABLE")?;
        let key = DecodingKey::from_rsa_components(n, e).map_err(|_| "AUTH_UNAVAILABLE")?;
        if keys.insert(kid.into(), key).is_some() {
            return Err("AUTH_UNAVAILABLE");
        }
    }
    Ok(keys)
}

#[cfg(test)]
mod tests {
    use super::*;
    use axum::{Json, Router, extract::State, routing::get};
    use std::sync::{
        Arc,
        atomic::{AtomicUsize, Ordering},
    };
    fn fixture() -> Value {
        serde_json::from_str(include_str!("../tests/fixtures/test-only-jwks.json")).unwrap()
    }

    #[test]
    fn rejects_duplicate_ids_weak_keys_and_nonverification_keys() {
        assert_eq!(
            parse(&serde_json::to_vec(&fixture()).unwrap())
                .unwrap()
                .len(),
            1
        );
        let mut duplicate = fixture();
        let key = duplicate["keys"][0].clone();
        duplicate["keys"].as_array_mut().unwrap().push(key);
        assert!(parse(&serde_json::to_vec(&duplicate).unwrap()).is_err());
        let mut weak = fixture();
        weak["keys"][0]["n"] = serde_json::json!("AQAB");
        assert!(parse(&serde_json::to_vec(&weak).unwrap()).is_err());
        let mut wrong = fixture();
        wrong["keys"][0]["use"] = serde_json::json!("enc");
        assert!(
            parse(&serde_json::to_vec(&wrong).unwrap())
                .unwrap()
                .is_empty()
        );
    }

    #[tokio::test]
    async fn caches_rotates_and_removes_keys_without_request_amplification() {
        let data = Arc::new(Mutex::new(fixture()));
        let calls = Arc::new(AtomicUsize::new(0));
        let app=Router::new().route("/keys",get(|State((data,calls)):State<(Arc<Mutex<Value>>,Arc<AtomicUsize>)>|async move{calls.fetch_add(1,Ordering::SeqCst);Json(data.lock().await.clone())})).with_state((data.clone(),calls.clone()));
        let listener = tokio::net::TcpListener::bind("127.0.0.1:0").await.unwrap();
        let url = format!("http://{}/keys", listener.local_addr().unwrap());
        let task = tokio::spawn(async move { axum::serve(listener, app).await.unwrap() });
        let remote = Remote::new(url.parse().unwrap()).unwrap();
        assert!(remote.key("first").await.is_ok());
        assert!(remote.key("first").await.is_ok());
        for _ in 0..5 {
            assert!(remote.key("attacker-selected-id").await.is_err());
        }
        assert_eq!(calls.load(Ordering::SeqCst), 1);
        data.lock().await["keys"][0]["kid"] = serde_json::json!("second");
        remote.cache.lock().await.attempted = None;
        assert!(remote.key("second").await.is_ok());
        assert!(remote.key("first").await.is_err());
        *data.lock().await = serde_json::json!({"keys":[]});
        {
            let mut cache = remote.cache.lock().await;
            cache.fetched = None;
            cache.attempted = None;
        }
        assert!(remote.key("second").await.is_err());
        assert!(remote.cache.lock().await.keys.is_empty());
        task.abort();
    }

    #[tokio::test]
    async fn unavailable_endpoint_fails_closed_and_is_backed_off() {
        let listener = tokio::net::TcpListener::bind("127.0.0.1:0").await.unwrap();
        let url = format!("http://{}/keys", listener.local_addr().unwrap());
        drop(listener);
        let remote = Remote::new(url.parse().unwrap()).unwrap();
        assert!(matches!(remote.key("key").await, Err("AUTH_UNAVAILABLE")));
        assert!(matches!(remote.key("key").await, Err("AUTH_UNAVAILABLE")));
        assert!(remote.cache.lock().await.attempted.is_some());
    }
}
