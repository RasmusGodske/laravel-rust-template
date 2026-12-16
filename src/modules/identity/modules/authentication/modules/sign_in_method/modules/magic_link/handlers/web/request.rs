use crate::modules::support::modules::runtime::modules::translation::TranslationQueryService;
use laravel::prelude::*;

use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::magic_link::data::MagicLinkRequestInput;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::magic_link::services::on_behalf::MagicLinkRequestCreationOnBehalfService;
use crate::modules::identity::modules::authentication::modules::sign_in_method::public::handlers::web::sign_in_page;

const LINK_SENT: &str = "identity-authentication-sign-in-method-magic-link-request-if-that-email-belongs-to";

pub async fn request(Valid(input): Valid<MagicLinkRequestInput>) -> laravel::Result<Redirect> {
    MagicLinkRequestCreationOnBehalfService::new(&Actor::anonymous())
        .request(&input.email)
        .await?;
    Ok(Redirect::route(sign_in_page, ()).with("status", TranslationQueryService::text_now(LINK_SENT, &[])))
}
