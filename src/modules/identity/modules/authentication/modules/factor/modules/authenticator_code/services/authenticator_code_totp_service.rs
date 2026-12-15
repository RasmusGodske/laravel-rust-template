//! Time-based one-time passwords (RFC 6238 with SHA-1, six digits, thirty seconds), and the base32 text apps read secrets in.

use hmac::{Hmac, KeyInit, Mac};
use sha1::Sha1;

pub(in crate::modules::identity::modules::authentication::modules::factor::modules::authenticator_code) const STEP_SECONDS: i64 = 30;
const ALPHABET: &[u8; 32] = b"ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

pub(in crate::modules::identity::modules::authentication::modules::factor::modules::authenticator_code) struct AuthenticatorCodeTotpService;

impl AuthenticatorCodeTotpService {
    /// The time step a moment falls in.
    pub(in crate::modules::identity::modules::authentication::modules::factor::modules::authenticator_code) fn step_at(
        unix_seconds: i64,
    ) -> i64 {
        unix_seconds / STEP_SECONDS
    }

    /// The six digits for a key and a time step.
    pub(in crate::modules::identity::modules::authentication::modules::factor::modules::authenticator_code) fn code_at(
        key: &[u8],
        step: i64,
    ) -> String {
        let mut mac = <Hmac<Sha1> as KeyInit>::new_from_slice(key).expect("HMAC takes a key of any length");
        mac.update(&(step as u64).to_be_bytes());
        let digest = mac.finalize().into_bytes();
        let offset = (digest[digest.len() - 1] & 0x0f) as usize;
        let binary = u32::from_be_bytes([
            digest[offset] & 0x7f,
            digest[offset + 1],
            digest[offset + 2],
            digest[offset + 3],
        ]);
        format!("{:06}", binary % 1_000_000)
    }

    /// The step within one step either way of `now_step` whose code is `code`, if any (clocks drift). Every candidate is
    /// compared, so how long it takes says nothing about which digits were right.
    pub(in crate::modules::identity::modules::authentication::modules::factor::modules::authenticator_code) fn matching_step(
        key: &[u8],
        now_step: i64,
        code: &str,
    ) -> Option<i64> {
        let mut found = None;
        for step in [now_step - 1, now_step, now_step + 1] {
            if Self::same(&Self::code_at(key, step), code) {
                found = found.max(Some(step));
            }
        }
        found
    }

    fn same(a: &str, b: &str) -> bool {
        a.len() == b.len() && a.bytes().zip(b.bytes()).fold(0u8, |diff, (x, y)| diff | (x ^ y)) == 0
    }

    /// The bytes a base32 text stands for (what an authenticator app computes with). Unknown characters are skipped.
    pub(in crate::modules::identity::modules::authentication::modules::factor::modules::authenticator_code) fn unbase32(
        text: &str,
    ) -> Vec<u8> {
        let mut out = Vec::new();
        let (mut buffer, mut bits) = (0u32, 0u32);
        for character in text.bytes() {
            let Some(value) = ALPHABET
                .iter()
                .position(|letter| *letter == character.to_ascii_uppercase())
            else {
                continue;
            };
            buffer = (buffer << 5) | value as u32;
            bits += 5;
            if bits >= 8 {
                out.push((buffer >> (bits - 8)) as u8);
                bits -= 8;
                buffer &= (1 << bits) - 1;
            }
        }
        out
    }

    pub(in crate::modules::identity::modules::authentication::modules::factor::modules::authenticator_code) fn base32(
        bytes: &[u8],
    ) -> String {
        let mut out = String::new();
        let (mut buffer, mut bits) = (0u32, 0u32);
        for byte in bytes {
            buffer = (buffer << 8) | u32::from(*byte);
            bits += 8;
            while bits >= 5 {
                out.push(ALPHABET[((buffer >> (bits - 5)) & 31) as usize] as char);
                bits -= 5;
            }
        }
        if bits > 0 {
            out.push(ALPHABET[((buffer << (5 - bits)) & 31) as usize] as char);
        }
        out
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    // RFC 6238 appendix B, SHA-1, key "12345678901234567890": the eight-digit codes, cut to their last six.
    #[test]
    fn matches_the_rfc_vectors() {
        let key = b"12345678901234567890";
        for (time, code) in [
            (59, "287082"),
            (1_111_111_109, "081804"),
            (1_111_111_111, "050471"),
            (1_234_567_890, "005924"),
            (2_000_000_000, "279037"),
            (20_000_000_000, "353130"),
        ] {
            assert_eq!(
                AuthenticatorCodeTotpService::code_at(key, AuthenticatorCodeTotpService::step_at(time)),
                code
            );
        }
    }

    #[test]
    fn base32_matches_rfc_4648() {
        assert_eq!(AuthenticatorCodeTotpService::base32(b"foobar"), "MZXW6YTBOI");
        assert_eq!(AuthenticatorCodeTotpService::base32(b"fo"), "MZXQ");
    }

    #[test]
    fn base32_round_trips() {
        let bytes = b"a secret of some length";
        assert_eq!(
            AuthenticatorCodeTotpService::unbase32(&AuthenticatorCodeTotpService::base32(bytes)),
            bytes
        );
    }

    #[test]
    fn accepts_one_step_either_way_and_no_more() {
        let key = b"12345678901234567890";
        let code = AuthenticatorCodeTotpService::code_at(key, 100);
        assert_eq!(AuthenticatorCodeTotpService::matching_step(key, 101, &code), Some(100));
        assert_eq!(AuthenticatorCodeTotpService::matching_step(key, 99, &code), Some(100));
        assert_eq!(AuthenticatorCodeTotpService::matching_step(key, 102, &code), None);
    }
}
