use crate::modules::support::modules::runtime::modules::action_check::RefusalReason;
use crate::modules::support::modules::runtime::modules::translation::TranslationQueryService;

/// Every way an action on the activity log can be refused.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub(in crate::modules::activity) enum ActivityRefusalReason {
    /// The subject's own module does not let this person see the subject (or nobody registered the subject type).
    SubjectHidden,
}

impl RefusalReason for ActivityRefusalReason {
    fn key(&self) -> &'static str {
        match self {
            Self::SubjectHidden => "activity.subject_hidden",
        }
    }

    fn message(&self) -> String {
        match self {
            Self::SubjectHidden => {
                TranslationQueryService::text_now("activity-activity-refusal-reason-you-may-not-see-what", &[])
            }
        }
    }
}
