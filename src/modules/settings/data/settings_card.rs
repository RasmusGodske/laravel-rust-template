use serde::Serialize;
use ts_rs::TS;

/// One card of the settings page: where one kind of setting is, said in a name and a line.
#[derive(Clone, Debug, Serialize, TS)]
pub struct SettingsCard {
    /// Stable, for tests and for a card that a module hides again.
    pub key: String,
    pub title: String,
    pub description: String,
    /// The name of an icon of the stock set's icon library; one the page does not know draws the settings icon.
    pub icon: String,
    /// The path of the page the card opens.
    pub href: String,
    /// What is waiting behind the card (a number to show on it), if the module wants one.
    pub count: Option<u32>,
    /// Where the card stands among the others: lower first, then by title.
    pub order: u32,
}
