//! `/adm`: the old addresses of the administration, which is gone: each answers with a redirect to where the page is now, so a bookmark still works.

use laravel::prelude::*;
use laravel::str::Uuid;

const USERS: &str = "/app/settings/users";
const SERVICE_ACCOUNTS: &str = "/app/settings/service-accounts";

pub fn routes(route: &mut Router) {
    route.get("/users", async || Redirect::to(USERS));
    route.get("/users/create", async || Redirect::to(format!("{USERS}/create")));
    route.get("/users/{id}/factors", async |Params(id): Params<Uuid>| {
        Redirect::to(format!("{USERS}/{id}/factors"))
    });
    route.get("/actors/{id}/activity", async |Params(id): Params<Uuid>| {
        Redirect::to(format!("{USERS}/{id}/activity"))
    });
    route.get("/service-accounts", async || Redirect::to(SERVICE_ACCOUNTS));
    route.get("/service-accounts/create", async || {
        Redirect::to(format!("{SERVICE_ACCOUNTS}/create"))
    });
}
