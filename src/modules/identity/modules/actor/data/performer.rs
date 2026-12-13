use serde::{Deserialize, Serialize};

use super::ActorId;

/// Who did it.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
pub enum Performer {
    User(ActorId),
    ServiceAccount(ActorId),
    ApiToken(ActorId),
    McpApp(ActorId),
    /// Nobody has signed in.
    Anonymous,
}
