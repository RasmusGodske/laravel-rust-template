use laravel_mcp::schema::{JsonSchema, Properties};
use laravel_mcp::{Reply, Request, Response, Tool};

use crate::modules::car::data::{CarError, CarInput};
use crate::modules::car::services::on_behalf::CarUpdateOnBehalfService;
use crate::modules::mcp::McpActorResolutionService;

pub struct UpdateCar;

impl Tool for UpdateCar {
    fn description(&self) -> String {
        "Changes a car: all of name, make and model year.".into()
    }

    fn schema(&self, schema: &JsonSchema) -> Properties {
        vec![
            ("id".into(), schema.string().description("The car's id.").required()),
            ("name".into(), schema.string().required()),
            ("make".into(), schema.string().required()),
            ("model_year".into(), schema.integer().required()),
        ]
    }

    async fn should_register(&self, request: &Request) -> bool {
        match McpActorResolutionService::actor_for(request).await {
            Ok(actor) => CarUpdateOnBehalfService::new(&actor).update_any_check().is_allowed(),
            Err(_) => false,
        }
    }

    async fn handle(&self, request: Request) -> laravel::Result<Reply> {
        let actor = McpActorResolutionService::actor_for(&request).await?;
        let (Some(id), Some(input)) = (
            request.string("id").and_then(|id| id.parse().ok()),
            CarInput::from_tool_request(&request),
        ) else {
            return CarError::NotFound.into_tool_reply();
        };
        match CarUpdateOnBehalfService::new(&actor).update(id, input).await {
            Ok(row) => Ok(Response::json(&serde_json::json!(row))?.into()),
            Err(error) => error.into_tool_reply(),
        }
    }
}
