use laravel_mcp::schema::{JsonSchema, Properties};
use laravel_mcp::{Reply, Request, Response, Tool};

use crate::modules::car::data::{CarError, CarInput};
use crate::modules::car::services::on_behalf::CarCreationOnBehalfService;
use crate::modules::mcp::McpActorResolutionService;

pub struct CreateCar;

impl Tool for CreateCar {
    fn description(&self) -> String {
        "Creates a car.".into()
    }

    fn schema(&self, schema: &JsonSchema) -> Properties {
        vec![
            (
                "name".into(),
                schema.string().description("What the car is called.").required(),
            ),
            ("make".into(), schema.string().description("Who made it.").required()),
            (
                "model_year".into(),
                schema.integer().description("The year of the model.").required(),
            ),
        ]
    }

    async fn should_register(&self, request: &Request) -> bool {
        match McpActorResolutionService::actor_for(request).await {
            Ok(actor) => CarCreationOnBehalfService::new(&actor).create_check().is_allowed(),
            Err(_) => false,
        }
    }

    async fn handle(&self, request: Request) -> laravel::Result<Reply> {
        let actor = McpActorResolutionService::actor_for(&request).await?;
        let Some(input) = CarInput::from_tool_request(&request) else {
            return CarError::NotFound.into_tool_reply();
        };
        match CarCreationOnBehalfService::new(&actor).create(input).await {
            Ok(row) => Ok(Response::json(&serde_json::json!(row))?.into()),
            Err(error) => error.into_tool_reply(),
        }
    }
}
