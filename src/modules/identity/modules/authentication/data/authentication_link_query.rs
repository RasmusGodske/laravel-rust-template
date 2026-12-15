use serde::Deserialize;

/// What a page's address may carry: the secret of a link the person opened to verify it is them.
#[derive(Deserialize)]
pub struct AuthenticationLinkQuery {
    pub link: Option<String>,
}
