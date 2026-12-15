use laravel::config::Section;

/// How pushes are sent. All of it is configuration.
#[derive(Clone, Debug, Section)]
pub(in crate::modules::push_notification) struct PushConfig {
    /// `fcm`, `fake`, or empty: `fake` outside production, disabled in production.
    #[env("PUSH_DRIVER", default = "")]
    pub(in crate::modules::push_notification) driver: String,

    /// The Firebase project id.
    #[env("FCM_PROJECT_ID", default = "")]
    pub(in crate::modules::push_notification) fcm_project_id: String,

    /// The Firebase service account, as JSON.
    #[env("FCM_SERVICE_ACCOUNT_JSON", default = "")]
    pub(in crate::modules::push_notification) fcm_service_account_json: String,

    /// The Firebase service account, as the path of a JSON file.
    #[env("FCM_SERVICE_ACCOUNT_FILE", default = "")]
    pub(in crate::modules::push_notification) fcm_service_account_file: String,
}
