use super::SignInRulesConfig;
use crate::modules::identity::modules::authentication::data::StepUpAction;

/// The project's rules for signing in, in one place: who must use a second factor, how long a session lasts, how fresh a
/// verification must be for which action. The template only reads them, at two points: the second-factor step ("does this
/// person need me?") and the step-up check ("verified within N minutes?"). A project changes the settings, or the functions
/// below when a setting is not enough.
pub struct SignInRules;

impl SignInRules {
    /// Must this person prove a second factor to get in?
    pub fn second_factor_required(is_admin: bool) -> bool {
        match laravel::config().section::<SignInRulesConfig>().second_factor.as_str() {
            "everyone" => true,
            "admins" => is_admin,
            _ => false,
        }
    }

    /// How many minutes a verification counts for the action.
    pub fn step_up_minutes(action: StepUpAction) -> i64 {
        let base = laravel::config().section::<SignInRulesConfig>().step_up_minutes;
        match action {
            StepUpAction::ChangeFactors | StepUpAction::ResetFactors => base,
        }
    }

    /// How many days a session lasts.
    pub fn session_days() -> i64 {
        laravel::config().section::<SignInRulesConfig>().session_days
    }
}
