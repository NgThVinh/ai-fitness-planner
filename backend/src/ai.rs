use serde_json::{Value, json};
use std::time::Duration;

pub struct Provider {
    client: reqwest::Client,
    endpoint: reqwest::Url,
    model: String,
    key: String,
}
impl Provider {
    pub fn new(endpoint: &str, model: String, key: String) -> Result<Self, &'static str> {
        let endpoint = reqwest::Url::parse(endpoint).map_err(|_| "Invalid AI endpoint")?;
        let loopback = matches!(endpoint.host_str(), Some("127.0.0.1") | Some("[::1]"));
        if (endpoint.scheme() != "https" && !(endpoint.scheme() == "http" && loopback))
            || !endpoint.username().is_empty()
            || endpoint.password().is_some()
            || endpoint.query().is_some()
            || model.trim().is_empty()
            || key.trim().is_empty()
        {
            return Err("Invalid AI configuration");
        }
        let client = reqwest::Client::builder()
            .redirect(reqwest::redirect::Policy::none())
            .connect_timeout(Duration::from_secs(5))
            .timeout(Duration::from_secs(45))
            .build()
            .map_err(|_| "AI client initialization failed")?;
        Ok(Self {
            client,
            endpoint,
            model,
            key,
        })
    }
    pub fn from_environment(
        get: impl Fn(&str) -> Option<String>,
    ) -> Result<Option<Self>, &'static str> {
        let values = ["KINETIQ_AI_ENDPOINT", "KINETIQ_AI_MODEL", "KINETIQ_AI_KEY"].map(get);
        if values.iter().all(Option::is_none) {
            return Ok(None);
        }
        let [Some(endpoint), Some(model), Some(key)] = values else {
            return Err("Incomplete AI configuration");
        };
        Self::new(&endpoint, model, key).map(Some)
    }
    pub async fn complete(&self, messages: Vec<Value>) -> Result<String, &'static str> {
        let mut response=self.client.post(self.endpoint.clone()).bearer_auth(&self.key)
            .json(&json!({"model":self.model,"messages":messages,"max_completion_tokens":1200,"store":false}))
            .send().await.map_err(|_|"AI_UNAVAILABLE")?;
        if !response.status().is_success() {
            return Err("AI_UNAVAILABLE");
        }
        let mut bytes = vec![];
        while let Some(chunk) = response.chunk().await.map_err(|_| "AI_UNAVAILABLE")? {
            if bytes.len() + chunk.len() > 262144 {
                return Err("AI_RESPONSE_TOO_LARGE");
            }
            bytes.extend_from_slice(&chunk);
        }
        let value: Value = serde_json::from_slice(&bytes).map_err(|_| "AI_INVALID_RESPONSE")?;
        let text = value["choices"][0]["message"]["content"]
            .as_str()
            .filter(|s| !s.trim().is_empty() && s.len() <= 16000)
            .ok_or("AI_INVALID_RESPONSE")?;
        if value["choices"][0]["finish_reason"] != "stop" {
            return Err("AI_INCOMPLETE_RESPONSE");
        }
        Ok(text.into())
    }
}
