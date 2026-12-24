use std::future::Future;
use std::pin::Pin;

use super::SettingsCard;
use crate::modules::identity::modules::actor::Actor;

/// What a module answers when the settings page asks for its card: the card for this actor, or none.
pub type SettingsCardFuture<'a> = Pin<Box<dyn Future<Output = Option<SettingsCard>> + Send + 'a>>;

/// A module's card of the settings page. The module that has settings registers it where it lives, so this module does not know any of them.
pub struct SettingsCardHook {
    /// The card this actor is shown, or none when the module has nothing for them.
    pub card: for<'a> fn(&'a Actor) -> SettingsCardFuture<'a>,
}

inventory::collect!(SettingsCardHook);
