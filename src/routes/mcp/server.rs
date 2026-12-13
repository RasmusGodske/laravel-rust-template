//! The one MCP server: each module's tool set is mounted here by hand, nothing is discovered. A check fails on a module's
//! tool set this file never mounts. Each tool lists itself only for an actor its module's policy says could ever use it.

use laravel_mcp::server::{Server, Tools};

use crate::modules::car;

pub struct AppServer;

impl Server for AppServer {
    fn name(&self) -> String {
        "App".into()
    }

    fn version(&self) -> String {
        "0.1.0".into()
    }

    fn instructions(&self) -> String {
        "Tools for the cars of this app. Every call is made as the person who connected this client.".into()
    }

    fn tools(&self, tools: &mut Tools) {
        car::public::handlers::mcp::add_tools(tools);
    }
}
