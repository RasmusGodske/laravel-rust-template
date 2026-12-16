use crate::modules::support::modules::runtime::modules::translation::TranslationQueryService;
use laravel::prelude::*;

use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::Visitor;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::magic_link::services::on_behalf::MagicLinkConsumeUpdateOnBehalfService;
use crate::modules::identity::modules::authentication::modules::sign_in_method::public::handlers::web::sign_in_page;

const LINK_REFUSED: &str = "identity-authentication-sign-in-method-magic-link-consume-that-link-no-longer-works";

pub async fn consume(session: Session, visitor: Visitor, Params(token): Params<String>) -> laravel::Result<Redirect> {
    let guest = Actor::anonymous();
    let next = MagicLinkConsumeUpdateOnBehalfService::new(&guest)
        .consume(&session, &visitor, &token)
        .await?;
    if let Some(to) = next.destination() {
        return Ok(Redirect::to(&to));
    }
    Ok(Redirect::route(sign_in_page, ()).with("status", TranslationQueryService::text_now(LINK_REFUSED, &[])))
}
