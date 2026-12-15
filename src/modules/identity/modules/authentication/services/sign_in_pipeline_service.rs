use super::SignInAttemptQueryService;
use crate::modules::identity::modules::authentication::data::SignInStepRegistration;
use crate::modules::identity::modules::authentication::models::SignInAttempt;

/// Which step is next for an attempt: the first registered step, in order, that applies to this person and is not done yet.
pub(in crate::modules::identity::modules::authentication) struct SignInPipelineService;

impl SignInPipelineService {
    /// The page of the next step, or nothing when every step that applies is done.
    pub(in crate::modules::identity::modules::authentication) async fn next_path(
        attempt: &SignInAttempt,
    ) -> laravel::Result<Option<String>> {
        let info = SignInAttemptQueryService::info(attempt);
        let done = SignInAttemptQueryService::done_steps(attempt);
        let mut steps = inventory::iter::<SignInStepRegistration>
            .into_iter()
            .collect::<Vec<_>>();
        steps.sort_by_key(|step| step.order);
        for step in steps {
            if done.contains(&step.key) {
                continue;
            }
            if (step.needed)(&info).await? {
                return Ok(Some((step.path)()));
            }
        }
        Ok(None)
    }
}
