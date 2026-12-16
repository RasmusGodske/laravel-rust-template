/// Where one registered column stands.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct ProtectedColumnStatus {
    pub name: &'static str,
    pub count_on_previous_key: u64,
}
