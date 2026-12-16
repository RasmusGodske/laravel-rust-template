/// A tracker's DSN taken apart: `https://<key>@<host>/<project id>`.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct ErrorDsn {
    pub key: String,
    pub store_url: String,
}

impl ErrorDsn {
    /// None for a value that is not a DSN: an unreadable key means nothing is sent, never a crash.
    pub fn parse(dsn: &str) -> Option<Self> {
        let (scheme, rest) = dsn.trim().split_once("://")?;
        let (key, rest) = rest.split_once('@')?;
        let (host, project) = rest.rsplit_once('/')?;
        let key = key.split(':').next()?;
        if key.is_empty() || host.is_empty() || project.is_empty() || !matches!(scheme, "http" | "https") {
            return None;
        }
        Some(Self {
            key: key.to_owned(),
            store_url: format!("{scheme}://{host}/api/{project}/store/"),
        })
    }
}
