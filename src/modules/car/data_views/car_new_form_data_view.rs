use crate::modules::car::data::{CarError, CarFormValues};
use crate::modules::car::role_handlers::web::index;
use crate::modules::car::services::on_behalf::CarCreationOnBehalfService;
use crate::modules::car::views::CarFormViewData;
use crate::modules::identity::modules::actor::Actor;
use crate::modules::support::modules::runtime::modules::translation::TranslationQueryService;
use crate::modules::support::modules::runtime::modules::web_areas::RoutePathQueryService;
use crate::modules::web_shell::modules::breadcrumb::Breadcrumb;

/// The form for a new car.
pub struct CarNewFormDataView<'a> {
    actor: &'a Actor,
}

impl<'a> CarNewFormDataView<'a> {
    pub fn new(actor: &'a Actor) -> Self {
        Self { actor }
    }

    pub fn view(&self) -> Result<CarFormViewData, CarError> {
        if let Some(refusal) = CarCreationOnBehalfService::new(self.actor).create_check().refusal {
            return Err(CarError::Refused(refusal));
        }
        Ok(CarFormViewData {
            breadcrumbs: vec![
                Breadcrumb::link(
                    &TranslationQueryService::text_now("car-car-new-form-data-view-cars", &[]),
                    &RoutePathQueryService::of(index, ())?,
                ),
                Breadcrumb::current(&TranslationQueryService::text_now(
                    "car-car-new-form-data-view-new-car",
                    &[],
                )),
            ],
            car_id: None,
            values: CarFormValues::default(),
        })
    }
}
