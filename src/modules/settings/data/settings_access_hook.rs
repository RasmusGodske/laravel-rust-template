use std::future::Future;
use std::pin::Pin;

use crate::modules::identity::modules::actor::Actor;

/// What the access question answers: whether this actor may open the settings.
pub type SettingsAccessFuture<'a> = Pin<Box<dyn Future<Output = bool> + Send + 'a>>;

/// Who may open the settings. This module knows no people and no roles: the module that does (the one that knows who administers) registers the
/// answer where it lives, and the page opens for an actor when any registered answer says yes. With none registered nobody opens it.
pub struct SettingsAccessHook {
    pub may_open: for<'a> fn(&'a Actor) -> SettingsAccessFuture<'a>,
}

inventory::collect!(SettingsAccessHook);
