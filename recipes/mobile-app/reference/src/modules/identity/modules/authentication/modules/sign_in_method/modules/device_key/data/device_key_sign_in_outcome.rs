use super::DeviceKeyIssued;

/// How a sign-in with a key ended.
#[derive(Debug)]
pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::device_key) enum DeviceKeySignInOutcome
{
    /// A session was started; the phone stores the new key.
    SignedIn(DeviceKeyIssued),
    /// The key is unknown, revoked, expired, replaced, or its user cannot sign in.
    Refused,
}
