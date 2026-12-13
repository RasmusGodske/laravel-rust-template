use laravel_mcp::schema::{JsonSchema, Properties};
use laravel_mcp::{Reply, Request, Response, Tool, ToolAnnotations};

use crate::modules::car::data::CarError;
use crate::modules::car::services::on_behalf::CarQueryOnBehalfService;
use crate::modules::mcp::McpActorResolutionService;

pub struct GetCar;

impl Tool for GetCar {
    fn description(&self) -> String {
        "Shows one car by its id.".into()
    }

    fn schema(&self, schema: &JsonSchema) -> Properties {
        vec![("id".into(), schema.string().description("The car's id.").required())]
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
        let Some(id) = request.string("id").and_then(|id| id.parse().ok()) else {
            return CarError::NotFound.into_tool_reply();
        };
        match CarQueryOnBehalfService::new(&actor).row(id).await {
            Ok(row) => Ok(Response::json(&serde_json::json!(row))?.into()),
            Err(error) => error.into_tool_reply(),
        }
    }
}
