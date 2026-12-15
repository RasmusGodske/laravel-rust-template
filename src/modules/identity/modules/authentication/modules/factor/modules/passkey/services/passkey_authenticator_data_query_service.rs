use crate::modules::identity::modules::authentication::modules::factor::modules::passkey::data::PasskeyAuthenticatorData;

/// Reads the binary authenticator data and the COSE public key in it.
pub(in crate::modules::identity::modules::authentication::modules::factor::modules::passkey) struct PasskeyAuthenticatorDataQueryService;

impl PasskeyAuthenticatorDataQueryService {
    /// None when the bytes are not authenticator data this module accepts (anything but an ES256 key).
    pub(in crate::modules::identity::modules::authentication::modules::factor::modules::passkey) fn parse(
        bytes: &[u8],
    ) -> Option<PasskeyAuthenticatorData> {
        if bytes.len() < 37 {
            return None;
        }
        let rp_id_hash: [u8; 32] = bytes[..32].try_into().ok()?;
        let flags = bytes[32];
        let sign_count = u32::from_be_bytes(bytes[33..37].try_into().ok()?);
        let credential = if flags & 0x40 != 0 {
            let rest = bytes.get(37 + 16..)?;
            let length = usize::from(u16::from_be_bytes(rest.get(..2)?.try_into().ok()?));
            let id = rest.get(2..2 + length)?.to_vec();
            let key = Self::sec1_from_cose(rest.get(2 + length..)?)?;
            Some((id, key))
        } else {
            None
        };
        Some(PasskeyAuthenticatorData {
            rp_id_hash,
            flags,
            sign_count,
            credential,
        })
    }

    /// The uncompressed SEC1 point of a COSE EC2 P-256 key (algorithm -7), or none for any other key.
    fn sec1_from_cose(mut bytes: &[u8]) -> Option<Vec<u8>> {
        let value: ciborium::Value = ciborium::from_reader(&mut bytes).ok()?;
        let map = value.into_map().ok()?;
        let find = |label: i64| {
            map.iter()
                .find(|(key, _)| key.as_integer().is_some_and(|key| i128::from(key) == i128::from(label)))
                .map(|(_, value)| value)
        };
        let integer = |label: i64| find(label)?.as_integer().map(i128::from);
        if integer(1)? != 2 || integer(3)? != -7 || integer(-1)? != 1 {
            return None;
        }
        let x = find(-2)?.as_bytes()?;
        let y = find(-3)?.as_bytes()?;
        if x.len() != 32 || y.len() != 32 {
            return None;
        }
        let mut point = vec![0x04];
        point.extend_from_slice(x);
        point.extend_from_slice(y);
        Some(point)
    }
}
