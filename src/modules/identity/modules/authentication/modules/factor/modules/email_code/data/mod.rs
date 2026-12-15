mod email_code_input;
mod email_code_purpose;
mod email_code_refusal_reason;

pub use email_code_input::EmailCodeInput;
pub(in crate::modules::identity::modules::authentication::modules::factor::modules::email_code) use email_code_purpose::EmailCodePurpose;
pub(in crate::modules::identity::modules::authentication::modules::factor::modules::email_code) use email_code_refusal_reason::EmailCodeRefusalReason;
