use laravel::str::Uuid;

use super::{AuthenticatorCodeTotpService, AuthenticatorSecretCreationService};
use crate::modules::identity::modules::authentication::modules::factor::modules::authenticator_code::data::AuthenticatorCodeSetup;

/// Makes the secret a person adds to their authenticator app, and what shows it to them.
pub(in crate::modules::identity::modules::authentication::modules::factor::modules::authenticator_code) struct AuthenticatorCodeSetupCreationService;

impl AuthenticatorCodeSetupCreationService {
    pub(in crate::modules::identity::modules::authentication::modules::factor::modules::authenticator_code) async fn begin(
        user_id: Uuid,
        account: &str,
        issuer: &str,
    ) -> laravel::Result<AuthenticatorCodeSetup> {
        // 32 random characters as the key: far more than the 160 bits the standard asks for.
        let key = laravel::str::random(32);
        let secret = AuthenticatorCodeTotpService::base32(key.as_bytes());
        AuthenticatorSecretCreationService::begin(user_id, &secret).await?;
        let label = format!("{}:{}", Self::encode(issuer), Self::encode(account));
        let otpauth_uri = format!(
            "otpauth://totp/{label}?secret={secret}&issuer={}&algorithm=SHA1&digits=6&period=30",
            Self::encode(issuer)
        );
        let qr_svg = qrcode::QrCode::new(otpauth_uri.as_bytes())
            .map_err(|error| laravel::Error::from(std::io::Error::other(error.to_string())))?
            .render::<qrcode::render::svg::Color>()
            .min_dimensions(200, 200)
            .build();
        Ok(AuthenticatorCodeSetup {
            otpauth_uri,
            secret,
            qr_svg,
        })
    }

    /// The key bytes the secret text stands for are the characters that were drawn: read back as the same bytes.
    pub(in crate::modules::identity::modules::authentication::modules::factor::modules::authenticator_code) fn key_of(
        secret: &str,
    ) -> Vec<u8> {
        AuthenticatorCodeTotpService::unbase32(secret)
    }

    fn encode(text: &str) -> String {
        text.bytes()
            .map(|byte| match byte {
                b'A'..=b'Z' | b'a'..=b'z' | b'0'..=b'9' | b'-' | b'_' | b'.' | b'~' => (byte as char).to_string(),
                _ => format!("%{byte:02X}"),
            })
            .collect()
    }
}
