use crate::modules::support::modules::runtime::modules::translation::TranslationQueryService;
use laravel::str::Uuid;

use crate::modules::car::data::{CarError, CarFormValues};
use crate::modules::car::role_handlers::web::{index, show};
use crate::modules::car::services::on_behalf::{CarQueryOnBehalfService, CarUpdateOnBehalfService};
use crate::modules::car::views::CarFormViewData;
use crate::modules::identity::modules::actor::Actor;
use crate::modules::support::modules::runtime::modules::web_areas::RoutePathQueryService;
use crate::modules::web_shell::modules::breadcrumb::Breadcrumb;

/// The form for changing a car.
pub struct CarEditFormDataView<'a> {
    actor: &'a Actor,
}

impl<'a> CarEditFormDataView<'a> {
    pub fn new(actor: &'a Actor) -> Self {
        Self { actor }
    }

    pub async fn view(&self, id: Uuid) -> Result<CarFormViewData, CarError> {
        let car = CarQueryOnBehalfService::new(self.actor).row(id).await?;
        if let Some(refusal) = CarUpdateOnBehalfService::new(self.actor)
            .update_check(id)
            .await?
            .refusal
        {
            return Err(CarError::Refused(refusal));
        }
        Ok(CarFormViewData {
            breadcrumbs: vec![
                Breadcrumb::link(
                    &TranslationQueryService::text_now("car-car-edit-form-data-view-cars", &[]),
                    &RoutePathQueryService::of(index, ())?,
                ),
                Breadcrumb::link(&car.name, &RoutePathQueryService::of(show, car.id.as_str())?),
                Breadcrumb::current(&TranslationQueryService::text_now(
                    "car-car-edit-form-data-view-edit",
                    &[],
                )),
            ],
            car_id: Some(car.id.clone()),
            values: CarFormValues::from_row(&car),
        })
    }
}
