use laravel::str::Uuid;

/// How checking an assertion ended. A failure still says whose passkey it was, when that is known, so the failure is written down against them.
#[derive(Clone, Debug, PartialEq, Eq)]
pub(in crate::modules::identity::modules::authentication::modules::factor::modules::passkey) enum PasskeyAssertionOutcome
{
    Proven {
        user_id: Uuid,
        factor_id: Uuid,
    },
    Failed {
        user_id: Option<Uuid>,
        factor_id: Option<Uuid>,
    },
}
