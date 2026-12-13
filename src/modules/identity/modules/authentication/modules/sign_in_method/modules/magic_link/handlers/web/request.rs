use laravel::prelude::*;

use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::magic_link::data::MagicLinkRequestInput;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::magic_link::services::on_behalf::MagicLinkRequestCreationOnBehalfService;
use crate::modules::identity::modules::authentication::modules::sign_in_method::public::handlers::web::sign_in_page;

const LINK_SENT: &str = "If that email belongs to an account, a sign-in link is on its way.";

pub async fn request(Valid(input): Valid<MagicLinkRequestInput>) -> laravel::Result<Redirect> {
    MagicLinkRequestCreationOnBehalfService::new(&Actor::anonymous())
        .request(&input.email)
        .await?;
    Ok(Redirect::route(sign_in_page, ()).with("status", LINK_SENT))
}
