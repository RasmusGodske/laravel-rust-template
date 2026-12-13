use crate::modules::mcp::modules::app::models::OauthCode;

/// Reads authorization codes, by the hash they are stored under.
pub(in crate::modules::mcp::modules::app) struct OauthCodeQueryService;

impl OauthCodeQueryService {
    pub(in crate::modules::mcp::modules::app) async fn by_hash(hash: &str) -> laravel::Result<Option<OauthCode>> {
        OauthCode::first_where(OauthCode::code_hash.eq(hash)).await
    }
}
