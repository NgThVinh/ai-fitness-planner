use kinetiq_api::{Config, MIGRATOR, auth::Verifier, connect};

#[tokio::main]
async fn main() -> Result<(), Box<dyn std::error::Error>> {
    tracing_subscriber::fmt()
        .with_env_filter(
            tracing_subscriber::EnvFilter::try_from_default_env()
                .unwrap_or_else(|_| "kinetiq_api=info".into()),
        )
        .init();
    let config = Config::read(|key| std::env::var(key).ok())?;
    let verifier =
        Verifier::from_environment(|key| std::env::var(key).ok())?.map(std::sync::Arc::new);
    // Avoid logging connection strings and database errors containing credentials.
    let pool = connect(&config)
        .await
        .map_err(|_| "Database connection failed")?;
    MIGRATOR
        .run(&pool)
        .await
        .map_err(|_| "Database migration failed")?;
    let listener = tokio::net::TcpListener::bind(config.bind).await?;
    tracing::info!(address = %listener.local_addr()?, "API listening");
    let provider = kinetiq_api::ai::Provider::from_environment(|key| std::env::var(key).ok())?
        .map(std::sync::Arc::new);
    axum::serve(
        listener,
        kinetiq_api::router_with_services(pool.clone(), verifier, provider),
    )
    .with_graceful_shutdown(shutdown())
    .await?;
    pool.close().await;
    Ok(())
}

async fn shutdown() {
    #[cfg(unix)]
    {
        let mut terminate =
            tokio::signal::unix::signal(tokio::signal::unix::SignalKind::terminate())
                .expect("install shutdown signal handler");
        tokio::select! {
            _ = tokio::signal::ctrl_c() => {},
            _ = terminate.recv() => {},
        }
    }
    #[cfg(not(unix))]
    {
        let _ = tokio::signal::ctrl_c().await;
    }
}
