//! Service accounts and their tokens (mounted under `/settings/service-accounts`, admins only).

use laravel::prelude::*;

use crate::modules::identity::modules::api_token::public::handlers::web as api_tokens;
use crate::modules::identity::modules::service_account::public::handlers::web as service_accounts;

pub fn routes(route: &mut Router) {
    route.get("/", service_accounts::index);
    route.get("/create", service_accounts::create);
    route.post("/", service_accounts::store);
    route.post("/{id}/disable", service_accounts::disable);
    route.post("/{id}/enable", service_accounts::enable);
    route.post("/{id}/tokens", api_tokens::create_service_account_token);
}
