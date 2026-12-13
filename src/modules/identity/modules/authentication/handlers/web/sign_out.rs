use laravel::prelude::*;

use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::modules::sign_in_method::public::handlers::web::sign_in_page;
use crate::modules::identity::modules::authentication::services::on_behalf::UserSessionUpdateOnBehalfService;

pub async fn sign_out(actor: Actor, session: Session) -> laravel::Result<Redirect> {
    UserSessionUpdateOnBehalfService::new(&actor).sign_out(&session).await?;
    Ok(Redirect::route(sign_in_page, ()))
}
