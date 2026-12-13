//! `/adm`: administration, one file per thing administered.

use laravel::prelude::*;

mod service_accounts;
mod users;

pub fn routes(route: &mut Router) {
    route.group(users::routes);
    route.group(service_accounts::routes);
}
