use laravel::console::{Console, command};

use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::services::OidcSessionCheckService;

/// Ask the provider about the people who signed in through it, now, and say how many it still lets in, how many it refused (their sessions end) and how many it
/// gave no answer about. The schedule runs the same check every ten minutes; this is the way to see it work, or to run it after a provider's outage.
#[command("oidc:session-check")]
pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) async fn session_check(
    console: &mut Console,
) -> laravel::Result<()> {
    let run = OidcSessionCheckService::run().await?;
    console.info(format!(
        "Asked about people: {} still let in, {} refused (their sessions ended), {} with no answer, {} forgotten.",
        run.still_let_in_count, run.ended_count, run.unknown_count, run.forgotten_count
    ));
    Ok(())
}
