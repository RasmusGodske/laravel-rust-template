use serde::Serialize;
use ts_rs::TS;

use super::ApiTokenRow;

/// A token as it was just made: the only time its secret is shown.
#[derive(Clone, Debug, Serialize, TS)]
pub struct ApiTokenWithSecret {
    pub token: ApiTokenRow,
    pub secret: String,
}
