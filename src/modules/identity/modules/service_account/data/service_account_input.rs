use crate::modules::identity::modules::service_account::models::ServiceAccount;

#[laravel::input(fills = ServiceAccount)]
#[validate(anyone)]
pub struct ServiceAccountInput {
    #[validate(required, max_length(120))]
    pub name: String,
}
