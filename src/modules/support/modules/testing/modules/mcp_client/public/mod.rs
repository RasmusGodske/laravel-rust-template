//! What tests use: the OAuth flow by hand and one MCP call.

pub use crate::modules::support::modules::testing::modules::mcp_client::data::{REDIRECT, VERIFIER};
pub use crate::modules::support::modules::testing::modules::mcp_client::services::{
    challenge, connect, mcp, query_of, register,
};
