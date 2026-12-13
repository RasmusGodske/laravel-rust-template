use super::super::models::Car;

/// What the form sends: the only columns a request may write.
#[laravel::input(fills = Car)]
#[validate(anyone)]
pub struct CarInput {
    #[validate(required, max_length(120))]
    pub name: String,
    #[validate(required, max_length(120))]
    pub make: String,
    #[validate(required, min_value(1886), max_value(2200))]
    pub model_year: i32,
}

impl CarInput {
    /// The input an MCP tool call carries.
    pub(in crate::modules::car) fn from_tool_request(request: &laravel_mcp::Request) -> Option<Self> {
        serde_json::from_value(serde_json::json!({
            "name": request.string("name").unwrap_or_default(),
            "make": request.string("make").unwrap_or_default(),
            "model_year": request.integer("model_year"),
        }))
        .ok()
    }
}
