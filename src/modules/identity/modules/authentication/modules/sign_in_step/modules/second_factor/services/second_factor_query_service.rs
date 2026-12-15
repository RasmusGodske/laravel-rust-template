use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::modules::factor::{FactorKind, FactorQueryOnBehalfService};
use crate::modules::identity::modules::authentication::modules::sign_in_step::modules::second_factor::data::SecondFactorOptions;
use crate::modules::identity::modules::authentication::{SignInAttemptInfo, SignInRules};
use crate::modules::identity::modules::user::UserQueryOnBehalfService;

/// What the step asks and what the person can do about it.
pub(in crate::modules::identity::modules::authentication::modules::sign_in_step::modules::second_factor) struct SecondFactorQueryService;

impl SecondFactorQueryService {
    /// Does this person need to prove a second factor? The project's rule says who, and a method that already proved two
    /// (a passkey, a provider's own two-factor) is enough.
    pub(in crate::modules::identity::modules::authentication::modules::sign_in_step::modules::second_factor) async fn needed(
        attempt: &SignInAttemptInfo,
    ) -> laravel::Result<bool> {
        if attempt.factors_proven >= 2 {
            return Ok(false);
        }
        // Whoever may manage actors is an administrator for this rule.
        let is_admin = UserQueryOnBehalfService::new(&Actor::user(attempt.user_id))
            .manage_actors_check()
            .await
            .is_allowed();
        Ok(SignInRules::second_factor_required(is_admin))
    }

    /// The factors they can use, and the kinds they may set up when they have none.
    pub(in crate::modules::identity::modules::authentication::modules::sign_in_step::modules::second_factor) async fn options(
        attempt: &SignInAttemptInfo,
    ) -> laravel::Result<SecondFactorOptions> {
        let actor = Actor::user(attempt.user_id);
        let usable: Vec<_> = FactorQueryOnBehalfService::new(&actor)
            .own_rows()
            .await
            .map_err(laravel::Error::from)?
            .into_iter()
            .filter(|row| row.kind.as_sign_in_method() != Some(attempt.method.as_str()))
            .collect();
        let setup_kinds = if usable.is_empty() {
            FactorKind::ALL
                .into_iter()
                .filter(|kind| {
                    *kind != FactorKind::EmailLink && kind.as_sign_in_method() != Some(attempt.method.as_str())
                })
                .collect()
        } else {
            Vec::new()
        };
        Ok(SecondFactorOptions { usable, setup_kinds })
    }
}
