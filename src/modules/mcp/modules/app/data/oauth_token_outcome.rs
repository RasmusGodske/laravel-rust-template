use crate::modules::mcp::modules::app::data::TokenSet;

/// How a request at the token endpoint ended.
pub(in crate::modules::mcp::modules::app) enum OauthTokenOutcome {
    Tokens(TokenSet),
    /// The code, verifier or refresh token did not hold.
    Refused,
    /// A grant type the server does not offer.
    UnsupportedGrant,
}
