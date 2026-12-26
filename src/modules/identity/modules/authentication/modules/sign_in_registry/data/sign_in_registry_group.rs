/// Where a way's part of the sign-in page stands. The page places what it is given by group and knows no method.
#[derive(Clone, Copy, Debug, PartialEq, Eq, serde::Serialize, ts_rs::TS)]
#[serde(rename_all = "snake_case")]
pub enum SignInRegistryGroup {
    /// A way of one press: a provider's button, a passkey. Shown first.
    OnePress,
    /// A way that takes the person's email: the email group owns the field, the ways only say what they do with the address.
    Email,
}
