use crate::modules::support::modules::runtime::modules::translation::{TranslationArg, TranslationQueryService};
use laravel::str::Uuid;

use super::{FactorQueryService, FactorUpdateService};
use crate::modules::activity::ActivityCreationService;
use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::UserSessionUpdateService;
use crate::modules::identity::modules::authentication::modules::factor::data::FactorsResetOutcome;
use crate::modules::identity::modules::authentication::modules::factor::events::FactorsReset;
use crate::modules::identity::modules::user::UserIdentityService;
use crate::modules::support::modules::runtime::modules::outbound_mail::OutboundMailService;

/// The one place factors are reset: some or all of a person's factors are retired (their history stays), their sessions end, and
/// the person is told by email who did it, so a rogue or hacked admin does not go unseen.
pub struct FactorResetUpdateService;

impl FactorResetUpdateService {
    /// `factor_ids` names the ones to retire, or all of the person's when empty. `by` is the admin, or nobody for the server command;
    /// `actor` is who the activity entry names (none for the server command, which names itself).
    pub async fn reset(
        actor: Option<&Actor>,
        user_id: Uuid,
        factor_ids: &[Uuid],
        by: Option<Uuid>,
    ) -> laravel::Result<FactorsResetOutcome> {
        let by_name = match by {
            Some(admin) => UserIdentityService::find(admin).await?.map(|identity| identity.name),
            None => None,
        };
        let retired = laravel::db::transaction(async |_| {
            let active = FactorQueryService::active_of_user(user_id).await?;
            let mut retired = 0;
            for factor in active {
                if factor_ids.is_empty() || factor_ids.contains(&factor.id) {
                    FactorUpdateService::retire(factor, "reset", by.unwrap_or(user_id)).await?;
                    retired += 1;
                }
            }
            let event = FactorsReset {
                user_id: user_id.to_string(),
                by_user_id: by.map(|id| id.to_string()),
                retired,
            };
            match actor {
                Some(actor) => ActivityCreationService::record(actor, &event).await?,
                None => ActivityCreationService::record_by_schedule("factors:reset", &event).await?,
            }
            Ok::<_, laravel::Error>(retired)
        })
        .await?;
        UserSessionUpdateService::revoke_all_of_user(user_id).await?;
        if let Some(identity) = UserIdentityService::find(user_id).await? {
            let who = by_name.unwrap_or_else(|| {
                TranslationQueryService::text_default("identity-authentication-factor-reset-mail-nobody", &[])
            });
            OutboundMailService::send(
                &identity.email,
                &TranslationQueryService::text_default("identity-authentication-factor-reset-mail-subject", &[]),
                &TranslationQueryService::text_default(
                    "identity-authentication-factor-reset-mail-body",
                    &[("who", TranslationArg::from(who))],
                ),
            )
            .await?;
        }
        Ok(FactorsResetOutcome { retired })
    }
}
