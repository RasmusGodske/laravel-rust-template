//! Car's MCP tool set: one tool per file, each one call to an on-behalf service, the same ones the web handlers use. The
//! tool set is what the MCP route mounts; each tool lists itself only for an actor the policy says could ever use it.

use laravel_mcp::server::Tools;

mod create_car;
mod delete_car;
mod get_car;
mod list_cars;
mod update_car;

pub use create_car::CreateCar;
pub use delete_car::DeleteCar;
pub use get_car::GetCar;
pub use list_cars::ListCars;
pub use update_car::UpdateCar;

/// Adds every Car tool to the server's tool list.
pub fn add_tools(tools: &mut Tools) {
    tools.add(ListCars);
    tools.add(GetCar);
    tools.add(CreateCar);
    tools.add(UpdateCar);
    tools.add(DeleteCar);
}
