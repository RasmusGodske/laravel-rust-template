use crate::modules::support::modules::runtime::modules::translation::TranslationQueryService;
use laravel::str::Uuid;

use crate::modules::car::data::CarError;
use crate::modules::car::role_handlers::web::index;
use crate::modules::car::services::on_behalf::{CarQueryOnBehalfService, CarUpdateOnBehalfService};
use crate::modules::car::views::CarShowViewData;
use crate::modules::identity::modules::actor::Actor;
use crate::modules::support::modules::runtime::modules::web_areas::RoutePathQueryService;
use crate::modules::web_shell::modules::breadcrumb::Breadcrumb;

/// One car: it composes the on-behalf services' answers and decides nothing about who may see what.
pub struct CarShowDataView<'a> {
    actor: &'a Actor,
}

impl<'a> CarShowDataView<'a> {
    pub fn new(actor: &'a Actor) -> Self {
        Self { actor }
    }

    pub async fn view(&self, id: Uuid) -> Result<CarShowViewData, CarError> {
        let car = CarQueryOnBehalfService::new(self.actor).row(id).await?;
        Ok(CarShowViewData {
            breadcrumbs: vec![
                Breadcrumb::link(
                    &TranslationQueryService::text_now("car-car-show-data-view-cars", &[]),
                    &RoutePathQueryService::of(index, ())?,
                ),
                Breadcrumb::current(&car.name),
            ],
            update_check: CarUpdateOnBehalfService::new(self.actor).update_check(id).await?,
            car,
        })
    }
}
