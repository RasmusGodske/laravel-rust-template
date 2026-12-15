/// What the page's address may carry: the secret of a second-factor link.
#[derive(serde::Deserialize)]
pub struct SecondFactorLinkQuery {
    pub link: Option<String>,
}
