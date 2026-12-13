use serde::{Deserialize, Serialize};

/// Which shell frames the request: the one the route's prefix sets, once, in the web barrel.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum WebShellKind {
    Public,
    App,
    Admin,
    Mobile,
}
