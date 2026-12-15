use crate::modules::car::data::CarError;
use crate::modules::car::services::on_behalf::{CarCreationOnBehalfService, CarQueryOnBehalfService};
use crate::modules::car::views::CarIndexViewData;
use crate::modules::identity::modules::actor::Actor;
use crate::modules::support::modules::runtime::modules::translation::TranslationQueryService;
use crate::modules::web_shell::modules::breadcrumb::Breadcrumb;

/// The list of cars: it composes the on-behalf services' answers and decides nothing about who may see what.
pub struct CarIndexDataView<'a> {
    actor: &'a Actor,
}

impl<'a> CarIndexDataView<'a> {
    pub fn new(actor: &'a Actor) -> Self {
        Self { actor }
    }

    pub async fn view(&self) -> Result<CarIndexViewData, CarError> {
        Ok(CarIndexViewData {
            breadcrumbs: vec![Breadcrumb::current(&TranslationQueryService::text_now(
                "car-car-index-data-view-cars",
                &[],
            ))],
            cars: CarQueryOnBehalfService::new(self.actor).rows().await?,
            create_check: CarCreationOnBehalfService::new(self.actor).create_check(),
        })
    }
}
