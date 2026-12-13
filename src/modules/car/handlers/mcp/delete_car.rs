use laravel_mcp::schema::{JsonSchema, Properties};
use laravel_mcp::{Reply, Request, Response, Tool};

use crate::modules::car::data::CarError;
use crate::modules::car::services::on_behalf::CarDeletionOnBehalfService;
use crate::modules::mcp::McpActorResolutionService;

pub struct DeleteCar;

impl Tool for DeleteCar {
    fn description(&self) -> String {
        "Removes a car.".into()
    }

    fn schema(&self, schema: &JsonSchema) -> Properties {
        vec![("id".into(), schema.string().description("The car's id.").required())]
    }

    async fn should_register(&self, request: &Request) -> bool {
        match McpActorResolutionService::actor_for(request).await {
            Ok(actor) => CarDeletionOnBehalfService::new(&actor)
                .delete_any_check()
                .await
                .is_allowed(),
            Err(_) => false,
        }
    }

    async fn handle(&self, request: Request) -> laravel::Result<Reply> {
        let actor = McpActorResolutionService::actor_for(&request).await?;
        let Some(id) = request.string("id").and_then(|id| id.parse().ok()) else {
            return CarError::NotFound.into_tool_reply();
        };
        match CarDeletionOnBehalfService::new(&actor).delete(id).await {
            Ok(()) => Ok(Response::json(&serde_json::json!({ "deleted": true }))?.into()),
            Err(error) => error.into_tool_reply(),
        }
    }
}
