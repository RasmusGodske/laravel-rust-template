use laravel::prelude::*;

use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::Visitor;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::magic_link::services::on_behalf::MagicLinkConsumeUpdateOnBehalfService;
use crate::modules::identity::modules::authentication::modules::sign_in_method::public::handlers::web::sign_in_page;
use crate::modules::support::modules::runtime::modules::web_areas::WebArea;

const LINK_REFUSED: &str = "That link no longer works. Ask for a new one.";

pub async fn consume(session: Session, visitor: Visitor, Params(token): Params<String>) -> laravel::Result<Redirect> {
    let guest = Actor::anonymous();
    if MagicLinkConsumeUpdateOnBehalfService::new(&guest)
        .consume(&session, &visitor, &token)
        .await?
    {
        return Ok(Redirect::to(WebArea::App.path()));
    }
    Ok(Redirect::route(sign_in_page, ()).with("status", LINK_REFUSED))
}
