//! The actor the junction resolved for this request, for code that frames the response (the shells) and has no entry point to
//! receive it. Entry points are handed the actor as a parameter.

use crate::modules::identity::modules::actor::Actor;

pub struct CurrentActorQueryService;

pub(in crate::modules::identity::modules::authentication) const CONTEXT_KEY: &str = "actor";

impl CurrentActorQueryService {
    /// None on a route no junction resolved an actor for (the public areas).
    #[must_use]
    pub fn get() -> Option<Actor> {
        laravel::context::get::<Actor>(CONTEXT_KEY)
    }
}
