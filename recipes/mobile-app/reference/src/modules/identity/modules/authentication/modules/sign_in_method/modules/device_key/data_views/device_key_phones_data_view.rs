use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::device_key::data::DeviceKeyError;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::device_key::services::on_behalf::DeviceKeyQueryOnBehalfService;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::device_key::views::DeviceKeyPhonesViewData;
use crate::modules::web_shell::modules::breadcrumb::Breadcrumb;

/// A person's phones: the ones they signed in on, newest first.
pub struct DeviceKeyPhonesDataView<'a> {
    actor: &'a Actor,
}

impl<'a> DeviceKeyPhonesDataView<'a> {
    pub fn new(actor: &'a Actor) -> Self {
        Self { actor }
    }

    pub async fn view(&self) -> Result<DeviceKeyPhonesViewData, DeviceKeyError> {
        Ok(DeviceKeyPhonesViewData {
            breadcrumbs: vec![Breadcrumb::current("Your phones")],
            phones: DeviceKeyQueryOnBehalfService::new(self.actor).own_rows().await?,
        })
    }
}
