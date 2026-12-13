use laravel::str::Uuid;

/// The id of any actor: a user, a service account, a token, an MCP app. Random, never sequential.
pub type ActorId = Uuid;
