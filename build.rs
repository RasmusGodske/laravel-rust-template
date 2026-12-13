fn main() {
    println!("cargo::rerun-if-changed=database/migrations");
    println!("cargo::rerun-if-changed=database/schema");
    // The version is set by the release pipeline, never typed: a build outside it says so.
    for (name, fallback) in [("APP_VERSION", "0.0.0-dev"), ("APP_COMMIT", "unknown")] {
        println!("cargo::rerun-if-env-changed={name}");
        let value = std::env::var(name).ok().filter(|value| !value.is_empty());
        println!("cargo::rustc-env={name}={}", value.as_deref().unwrap_or(fallback));
    }
}
