use super::VisibilityFuture;
use crate::modules::identity::modules::actor::Actor;

/// A module's answer to "may this actor see entries about one of my subjects?". It asks its own
/// authorization; this module only collects the answers. Register one per subject type with
/// `inventory::submit!` in the module's events.
pub struct SubjectVisibility {
    pub type_key: &'static str,
    pub can_see: for<'a> fn(&'a Actor, &'a str) -> VisibilityFuture<'a>,
}

inventory::collect!(SubjectVisibility);
