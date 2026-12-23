use laravel::config::Section;

/// The proxies in front of the app whose `X-Forwarded-*` headers are believed.
#[derive(Clone, Debug, Section)]
pub struct ProxiesConfig {
    /// `*`, or addresses and networks separated by commas (`10.0.0.0/8`); empty trusts none. Behind a proxy that ends https (a workspace's address, a
    /// load balancer) the scheme and host the person used arrive only in those headers.
    #[env("TRUSTED_PROXIES", default = "")]
    pub trusted_proxies: String,
}
