use crate::modules::identity::modules::actor::Actor;
use crate::modules::settings::data::{SettingsCard, SettingsCardHook};

/// The cards the modules hand over for an actor. It reads and decides nothing about who may open the page.
pub(in crate::modules::settings) struct SettingsCardQueryService;

impl SettingsCardQueryService {
    /// Every card, in order: by `order`, then by title.
    pub(in crate::modules::settings) async fn all_for(actor: &Actor) -> Vec<SettingsCard> {
        let mut cards = Vec::new();
        for hook in inventory::iter::<SettingsCardHook> {
            if let Some(card) = (hook.card)(actor).await {
                cards.push(card);
            }
        }
        cards.sort_by(|a, b| a.order.cmp(&b.order).then_with(|| a.title.cmp(&b.title)));
        cards
    }
}
