use serde::{Deserialize, Serialize};

use super::ActorId;

/// Whose access applies.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
pub enum Principal {
    User(ActorId),
    ServiceAccount(ActorId),
    /// Nobody has signed in: the public space, sign-in and sign-up.
    Anonymous,
}
