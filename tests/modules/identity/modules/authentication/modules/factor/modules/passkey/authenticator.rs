//! A tiny software authenticator: a P-256 key and the bytes a browser would hand back, so the ceremonies run without a browser.

use base64::Engine;
use base64::engine::general_purpose::URL_SAFE_NO_PAD;
use ciborium::Value;
use p256::ecdsa::signature::Signer;
use p256::ecdsa::{Signature, SigningKey};
use serde_json::{Value as Json, json};
use sha2::{Digest, Sha256};

pub const ORIGIN: &str = "http://localhost";
pub const RP_ID: &str = "localhost";
pub const PRESENT: u8 = 0x01;
pub const VERIFIED: u8 = 0x04;

pub struct Authenticator {
    key: SigningKey,
    pub credential_id: Vec<u8>,
    pub counter: u32,
}

/// What a test may get wrong on purpose.
#[derive(Clone)]
pub struct Quirks {
    pub origin: String,
    pub flags: u8,
    pub counter: Option<u32>,
}

impl Default for Quirks {
    fn default() -> Self {
        Self {
            origin: ORIGIN.to_owned(),
            flags: PRESENT | VERIFIED,
            counter: None,
        }
    }
}

fn b64(bytes: &[u8]) -> String {
    URL_SAFE_NO_PAD.encode(bytes)
}

impl Authenticator {
    pub fn new(seed: u8) -> Self {
        Self {
            key: SigningKey::from_bytes(&[seed; 32].into()).unwrap(),
            credential_id: vec![seed; 16],
            counter: 0,
        }
    }

    fn cose_key(&self) -> Vec<u8> {
        let point = self.key.verifying_key().to_sec1_point(false);
        let key = Value::Map(vec![
            (Value::Integer(1.into()), Value::Integer(2.into())),
            (Value::Integer(3.into()), Value::Integer((-7).into())),
            (Value::Integer((-1).into()), Value::Integer(1.into())),
            (Value::Integer((-2).into()), Value::Bytes(point.x().unwrap().to_vec())),
            (Value::Integer((-3).into()), Value::Bytes(point.y().unwrap().to_vec())),
        ]);
        let mut out = Vec::new();
        ciborium::into_writer(&key, &mut out).unwrap();
        out
    }

    fn auth_data(&self, flags: u8, counter: u32, with_credential: bool) -> Vec<u8> {
        let mut data = Sha256::digest(RP_ID.as_bytes()).to_vec();
        data.push(flags | if with_credential { 0x40 } else { 0 });
        data.extend_from_slice(&counter.to_be_bytes());
        if with_credential {
            data.extend_from_slice(&[0; 16]);
            data.extend_from_slice(&(self.credential_id.len() as u16).to_be_bytes());
            data.extend_from_slice(&self.credential_id);
            data.extend_from_slice(&self.cose_key());
        }
        data
    }

    fn client_data(kind: &str, challenge: &str, origin: &str) -> Vec<u8> {
        json!({ "type": kind, "challenge": challenge, "origin": origin, "crossOrigin": false })
            .to_string()
            .into_bytes()
    }

    /// The answer to the options of `navigator.credentials.create`.
    pub fn register(&mut self, options: &Json, quirks: &Quirks) -> Json {
        let challenge = options["publicKey"]["challenge"].as_str().unwrap();
        let counter = quirks.counter.unwrap_or(0);
        self.counter = counter;
        let attestation = Value::Map(vec![
            (Value::Text("fmt".into()), Value::Text("none".into())),
            (Value::Text("attStmt".into()), Value::Map(vec![])),
            (
                Value::Text("authData".into()),
                Value::Bytes(self.auth_data(quirks.flags, counter, true)),
            ),
        ]);
        let mut object = Vec::new();
        ciborium::into_writer(&attestation, &mut object).unwrap();
        json!({
            "id": b64(&self.credential_id),
            "response": {
                "clientDataJSON": b64(&Self::client_data("webauthn.create", challenge, &quirks.origin)),
                "attestationObject": b64(&object),
            }
        })
    }

    /// The answer to the options of `navigator.credentials.get`; the counter moves on by one unless the quirks say otherwise.
    pub fn assert(&mut self, options: &Json, quirks: &Quirks, user_handle: Option<&[u8]>) -> Json {
        let challenge = options["publicKey"]["challenge"].as_str().unwrap();
        self.counter = quirks.counter.unwrap_or(self.counter + 1);
        let authenticator_data = self.auth_data(quirks.flags, self.counter, false);
        let client_data = Self::client_data("webauthn.get", challenge, &quirks.origin);
        let mut signed = authenticator_data.clone();
        signed.extend_from_slice(&Sha256::digest(&client_data));
        let signature: Signature = self.key.sign(&signed);
        json!({
            "id": b64(&self.credential_id),
            "response": {
                "clientDataJSON": b64(&client_data),
                "authenticatorData": b64(&authenticator_data),
                "signature": b64(signature.to_der().as_bytes()),
                "userHandle": user_handle.map(b64),
            }
        })
    }
}
