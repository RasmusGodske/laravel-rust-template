//! Service accounts and their tokens.

use laravel::prelude::*;

use crate::modules::identity::modules::api_token::public::handlers::web as api_tokens;
use crate::modules::identity::modules::service_account::public::handlers::web as service_accounts;

pub fn routes(route: &mut Router) {
    route.get("/service-accounts", service_accounts::index);
    route.get("/service-accounts/create", service_accounts::create);
    route.post("/service-accounts", service_accounts::store);
    route.post("/service-accounts/{id}/disable", service_accounts::disable);
    route.post("/service-accounts/{id}/enable", service_accounts::enable);
    route.post(
        "/service-accounts/{id}/tokens",
        api_tokens::create_service_account_token,
    );
}
