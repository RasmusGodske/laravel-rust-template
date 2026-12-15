use crate::modules::car::data::CarError;
use crate::modules::car::services::on_behalf::CarQueryOnBehalfService;
use crate::modules::car::views::CarMobileIndexViewData;
use crate::modules::identity::modules::actor::Actor;
use crate::modules::support::modules::runtime::modules::translation::TranslationQueryService;
use crate::modules::web_shell::modules::breadcrumb::Breadcrumb;

/// The phone's list of cars: only what a phone screen shows.
pub struct CarMobileIndexDataView<'a> {
    actor: &'a Actor,
}

impl<'a> CarMobileIndexDataView<'a> {
    pub fn new(actor: &'a Actor) -> Self {
        Self { actor }
    }

    pub async fn view(&self) -> Result<CarMobileIndexViewData, CarError> {
        Ok(CarMobileIndexViewData {
            breadcrumbs: vec![Breadcrumb::current(&TranslationQueryService::text_now(
                "car-car-mobile-index-data-view-cars",
                &[],
            ))],
            cars: CarQueryOnBehalfService::new(self.actor).rows().await?,
        })
    }
}
