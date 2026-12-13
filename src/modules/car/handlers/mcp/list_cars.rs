use laravel_mcp::{Reply, Request, Response, Tool, ToolAnnotations};

use crate::modules::car::services::on_behalf::CarQueryOnBehalfService;
use crate::modules::mcp::McpActorResolutionService;

pub struct ListCars;

impl Tool for ListCars {
    fn description(&self) -> String {
        "Lists every car.".into()
    }

    fn annotations(&self) -> ToolAnnotations {
        ToolAnnotations::new().read_only().idempotent()
    }

    async fn should_register(&self, request: &Request) -> bool {
        match McpActorResolutionService::actor_for(request).await {
            Ok(actor) => CarQueryOnBehalfService::new(&actor).list_check().is_allowed(),
            Err(_) => false,
        }
    }

    async fn handle(&self, request: Request) -> laravel::Result<Reply> {
        let actor = McpActorResolutionService::actor_for(&request).await?;
        match CarQueryOnBehalfService::new(&actor).rows().await {
            Ok(rows) => Ok(Response::json(&serde_json::json!(rows))?.into()),
            Err(error) => error.into_tool_reply(),
        }
    }
}
