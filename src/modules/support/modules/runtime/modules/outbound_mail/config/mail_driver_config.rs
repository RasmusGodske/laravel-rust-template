use laravel::config::Section;

#[derive(Clone, Debug, Section)]
pub(in crate::modules::support::modules::runtime::modules::outbound_mail) struct MailDriverConfig {
    /// `fake` keeps mail in the local inbox; `real` sends it. Outside production the default is `fake`.
    #[env("MAIL_DRIVER", default = "")]
    pub(in crate::modules::support::modules::runtime::modules::outbound_mail) driver: String,
}
