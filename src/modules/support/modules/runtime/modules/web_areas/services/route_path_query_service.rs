use laravel::routing::RouteHandler;
use laravel::url::RouteParams;

/// The path of a route, found from the handler that handles it, so a link follows the route when its path changes and a
/// removed handler is a compile error. The framework builds a whole URL; a page links to the path.
pub struct RoutePathQueryService;

impl RoutePathQueryService {
    /// `/app/cars/{id}` for `show` and the id, without scheme or host.
    pub fn of<H, T>(handler: H, parameters: impl RouteParams) -> laravel::Result<String>
    where
        H: RouteHandler<T>,
    {
        let url = laravel::url::route(handler, parameters)?;
        Ok(Self::without_origin(&url))
    }

    fn without_origin(url: &str) -> String {
        match url.split_once("://") {
            Some((_, rest)) => rest
                .find('/')
                .map_or_else(|| "/".to_owned(), |start| rest[start..].to_owned()),
            None => url.to_owned(),
        }
    }
}
