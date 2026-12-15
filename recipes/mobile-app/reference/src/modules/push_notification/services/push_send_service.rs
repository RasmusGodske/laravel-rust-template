use std::sync::{Mutex, OnceLock};

use laravel::str::Uuid;

use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::device_key::{
    DeviceKeyPushTarget, DeviceKeyQueryService,
};
use crate::modules::push_notification::config::PushConfig;
use crate::modules::push_notification::data::{PushMessage, PushSendReport, PushSentMessage};
use crate::modules::push_notification::services::FcmPushService;

static FAKE_SENT: OnceLock<Mutex<Vec<PushSentMessage>>> = OnceLock::new();

/// The one place a push goes out: to every live phone of a user that registered a token, through the configured driver.
pub struct PushSendService;

/// Which driver is on.
enum Driver {
    Fcm,
    Fake,
    Disabled,
}

impl PushSendService {
    /// Sends the message to the user's phones. Where no sender is configured nothing is attempted and the report says so.
    pub async fn send_to_user(user_id: Uuid, message: &PushMessage) -> laravel::Result<PushSendReport> {
        let driver = Self::driver();
        if matches!(driver, Driver::Disabled) {
            tracing::warn!(
                "push is disabled: set PUSH_DRIVER=fcm with FCM_PROJECT_ID and a service account, or PUSH_DRIVER=fake"
            );
            return Ok(PushSendReport {
                disabled: true,
                ..PushSendReport::default()
            });
        }
        let targets = DeviceKeyQueryService::push_targets(user_id).await?;
        let mut report = PushSendReport::default();
        for target in targets {
            match Self::send_one(&driver, &target, message).await {
                Ok(()) => report.sent += 1,
                Err(Some(stale)) => {
                    report.failed += 1;
                    report.stale_device_ids.push(stale);
                }
                Err(None) => report.failed += 1,
            }
        }
        Ok(report)
    }

    /// What the fake was asked to send to a token, oldest first.
    #[must_use]
    pub fn fake_sent_to(token: &str) -> Vec<PushSentMessage> {
        FAKE_SENT
            .get_or_init(Default::default)
            .lock()
            .map(|sent| sent.iter().filter(|kept| kept.token == token).cloned().collect())
            .unwrap_or_default()
    }

    /// `Err(Some(device id))` when the sender no longer knows the token, `Err(None)` for any other failure (logged).
    async fn send_one(
        driver: &Driver,
        target: &DeviceKeyPushTarget,
        message: &PushMessage,
    ) -> Result<(), Option<String>> {
        match driver {
            Driver::Fake => {
                if let Ok(mut sent) = FAKE_SENT.get_or_init(Default::default).lock() {
                    sent.push(PushSentMessage {
                        token: target.token.clone(),
                        message: message.clone(),
                    });
                }
                Ok(())
            }
            Driver::Fcm => FcmPushService::send(target, message).await,
            Driver::Disabled => Err(None),
        }
    }

    fn driver() -> Driver {
        let config = laravel::config();
        match config.section::<PushConfig>().driver.as_str() {
            "fcm" => Driver::Fcm,
            "fake" => Driver::Fake,
            "" if !config.app.env.is_production() => Driver::Fake,
            _ => Driver::Disabled,
        }
    }
}
