/// The parts of the authenticator data the server checks.
pub(in crate::modules::identity::modules::authentication::modules::factor::modules::passkey) struct PasskeyAuthenticatorData
{
    pub(in crate::modules::identity::modules::authentication::modules::factor::modules::passkey) rp_id_hash: [u8; 32],
    pub(in crate::modules::identity::modules::authentication::modules::factor::modules::passkey) flags: u8,
    pub(in crate::modules::identity::modules::authentication::modules::factor::modules::passkey) sign_count: u32,
    /// The credential id and the public key as SEC1 bytes, present when a credential was created.
    pub(in crate::modules::identity::modules::authentication::modules::factor::modules::passkey) credential:
        Option<(Vec<u8>, Vec<u8>)>,
}

impl PasskeyAuthenticatorData {
    const USER_PRESENT: u8 = 0x01;
    const USER_VERIFIED: u8 = 0x04;

    /// The person was there and the device checked it was them (face, finger or device code).
    pub(in crate::modules::identity::modules::authentication::modules::factor::modules::passkey) fn present_and_verified(
        &self,
    ) -> bool {
        self.flags & Self::USER_PRESENT != 0 && self.flags & Self::USER_VERIFIED != 0
    }
}
