use serde::{Deserialize, Serialize};

/// What a job carries beside its own data: who started it, when someone did. `A` is the project's actor type.
///
/// An actor is present exactly when someone triggered the job, and the job then acts through on-behalf services. It is absent
/// when the schedule or the system runs the job, and the job then calls base services. Nobody is invented for the second case.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
pub struct JobContext<A> {
    actor: Option<A>,
}

impl<A> JobContext<A> {
    /// Someone triggered the job and it acts for them.
    #[must_use]
    pub fn triggered_by(actor: A) -> Self {
        Self { actor: Some(actor) }
    }

    /// The schedule or the system runs the job: there is nobody to act for.
    #[must_use]
    pub fn scheduled() -> Self {
        Self { actor: None }
    }

    #[must_use]
    pub fn actor(&self) -> Option<&A> {
        self.actor.as_ref()
    }

    /// How logs say who started the job. It never names the actor.
    #[must_use]
    pub fn started_by(&self) -> &'static str {
        if self.actor.is_some() {
            "a person or a service"
        } else {
            "the schedule"
        }
    }
}
