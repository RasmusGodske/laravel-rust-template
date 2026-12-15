use laravel::inertia::Page;

use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::device_key::data_views::DeviceKeyPhonesDataView;

/// The person's phones.
pub async fn phones(actor: Actor) -> laravel::Result<Page> {
    Ok(DeviceKeyPhonesDataView::new(&actor).view().await?.render())
}
