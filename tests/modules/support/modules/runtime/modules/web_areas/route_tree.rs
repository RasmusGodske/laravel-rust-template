//! The registered routes form a tree of funnels (`docs/paths.md`): an area, then one access level, each prefix with its
//! whole stack set once, then plain REST. Each rule is a function of the route list, so the tests below can feed it a
//! fixture that breaks it and watch it fail.

use std::collections::{BTreeMap, BTreeSet};
use std::fs;
use std::path::{Path, PathBuf};

use app::modules::support::modules::runtime::modules::web_areas::WebArea;
use laravel::testing::prelude::*;

/// One registered route, with what the checks need of it.
#[derive(Clone, Debug)]
struct RouteLine {
    methods: Vec<String>,
    uri: String,
    handler: String,
    /// Every middleware's type name, outermost first.
    middleware: Vec<String>,
}

impl RouteLine {
    /// A browser route with the web group every one of them shares, and `stack` after it.
    fn web(methods: &[&str], uri: &str, handler: &str, stack: &[&str]) -> Self {
        let mut middleware = vec![
            "EncryptCookies",
            "StartSession",
            "PreventRequestForgery",
            "HandleInertiaRequests",
        ];
        middleware.extend(stack);
        Self {
            methods: methods.iter().map(|method| (*method).to_owned()).collect(),
            uri: uri.to_owned(),
            handler: handler.to_owned(),
            middleware: middleware.into_iter().map(str::to_owned).collect(),
        }
    }

    fn is_web(&self) -> bool {
        self.middleware.iter().any(|name| name == "PreventRequestForgery")
    }

    fn is_get(&self) -> bool {
        self.methods.iter().any(|method| method == "GET")
    }

    /// What the route's own prefix and group added, after the web group every browser route shares.
    fn own_stack(&self) -> Vec<&str> {
        let start = self
            .middleware
            .iter()
            .position(|name| name == "HandleInertiaRequests")
            .or_else(|| self.middleware.iter().position(|name| name == "PreventRequestForgery"))
            .map_or(0, |index| index + 1);
        self.middleware[start..].iter().map(String::as_str).collect()
    }

    fn segments(&self) -> Vec<&str> {
        self.uri.split('/').filter(|segment| !segment.is_empty()).collect()
    }
}

fn short(name: &str) -> String {
    name.rsplit("::").next().unwrap_or(name).to_owned()
}

fn lines_of(app: &Application) -> Vec<RouteLine> {
    app.routes()
        .iter()
        .filter(|route| {
            let framework = route.handler.starts_with("laravel")
                || route.uri.contains("{fallback}")
                || route.uri.starts_with("/_workflow")
                || route.uri == "/health";
            !framework
        })
        .map(|route| RouteLine {
            methods: route.methods.clone(),
            uri: route.uri.clone(),
            handler: route.handler.clone(),
            middleware: route.middleware.iter().map(|name| short(name)).collect(),
        })
        .collect()
}

/// The areas a web route can be in, longest path first so `/mobile/app` is not taken for `/mobile`.
const WEB_AREAS: [WebArea; 6] = [
    WebArea::MobileAuth,
    WebArea::MobileApp,
    WebArea::Auth,
    WebArea::App,
    WebArea::Admin,
    WebArea::Dev,
];

fn within(uri: &str, prefix: &str) -> bool {
    uri == prefix || uri.starts_with(&format!("{prefix}/"))
}

/// The whole stack of an area's routes: what its junction adds, and nothing the junction does not.
fn stack_of_area(area: Option<WebArea>) -> &'static [&'static str] {
    match area {
        None | Some(WebArea::Auth | WebArea::Dev) => &["Throttle", "in_public_shell"],
        Some(WebArea::App) => &["require_signed_in", "in_app_shell"],
        // The old administration addresses: only redirects, so nothing but the web group.
        Some(WebArea::Admin) => &[],
        Some(WebArea::MobileAuth) => &["in_mobile_shell", "Throttle"],
        Some(WebArea::MobileApp) => &["in_mobile_shell", "require_signed_in_on_mobile"],
        Some(WebArea::Mobile) => &[],
    }
}

/// Rules 1 to 4: every path starts with its area, directly under an area only access segments, and every route under a
/// prefix has that prefix's whole stack: the same for all of them, and none of it removed.
fn area_problems(routes: &[RouteLine]) -> Vec<String> {
    let mut problems = Vec::new();
    for route in routes.iter().filter(|route| route.is_web()) {
        let label = format!("{:?} {}", route.methods, route.uri);
        let area = WEB_AREAS.iter().copied().find(|area| within(&route.uri, area.path()));
        if area.is_none() {
            if within(&route.uri, WebArea::Mobile.path()) {
                problems.push(format!(
                    "{label}: directly under {} only {} and {} may sit, never a feature",
                    WebArea::Mobile.path(),
                    WebArea::MobileAuth.path(),
                    WebArea::MobileApp.path()
                ));
                continue;
            }
            if route.uri != "/" && !within(&route.uri, "/.well-known") {
                problems.push(format!(
                    "{label}: a feature at the root. Every path starts with its area and an access segment; only public content (`/`, `/.well-known`) sits at the root"
                ));
                continue;
            }
        }
        let expected = stack_of_area(area);
        let own = route.own_stack();
        if own != expected {
            let missing: Vec<_> = expected.iter().filter(|name| !own.contains(name)).collect();
            let extra: Vec<_> = own.iter().filter(|name| !expected.contains(name)).collect();
            problems.push(format!(
                "{label}: its stack is {own:?}, the stack of {} is {expected:?} (missing {missing:?}, extra {extra:?}). A route under a prefix has its prefix's stack, set once at the prefix, never removed or added to a single route",
                area.map_or("the root", |area| area.path())
            ));
        }
    }
    problems
}

/// Rule 6: no level mixes fixed words and parameters, except `create`.
fn mixing_problems(routes: &[RouteLine]) -> Vec<String> {
    let mut levels: BTreeMap<String, (BTreeSet<String>, BTreeSet<String>)> = BTreeMap::new();
    for route in routes {
        let mut at = String::new();
        for segment in route.segments() {
            let level = levels.entry(at.clone()).or_default();
            if segment.starts_with('{') {
                level.1.insert(segment.to_owned());
            } else {
                level.0.insert(segment.to_owned());
            }
            at = format!("{at}/{segment}");
        }
    }
    levels
        .into_iter()
        .filter_map(|(at, (fixed, params))| {
            let others: Vec<_> = fixed.iter().filter(|word| *word != "create").collect();
            (!params.is_empty() && !others.is_empty()).then(|| {
                format!(
                    "{}: a level that mixes the fixed {others:?} with the parameter {params:?}. Only `create` may sit beside an id: put the action after the id (`/cars/{{id}}/archive`)",
                    if at.is_empty() { "/" } else { &at }
                )
            })
        })
        .collect()
}

/// Rule 7: a path with two parameters says which are scoped ids: `{scoped_issue}`.
fn scoped_id_problems(routes: &[RouteLine]) -> Vec<String> {
    routes
        .iter()
        .filter_map(|route| {
            let params: Vec<_> = route
                .segments()
                .into_iter()
                .filter(|segment| segment.starts_with('{'))
                .collect();
            let unmarked: Vec<_> = params.iter().skip(1).filter(|param| !param.starts_with("{scoped_")).collect();
            (params.len() > 1 && !unmarked.is_empty()).then(|| {
                format!(
                    "{}: two parameters, {unmarked:?} not marked as a scoped id. Nest to list or create children, never to address one; a child whose id means something only inside its parent names it `{{scoped_<name>}}`",
                    route.uri
                )
            })
        })
        .collect()
}

/// Rule 8: lowercase, words joined with hyphens.
fn spelling_problems(routes: &[RouteLine]) -> Vec<String> {
    routes
        .iter()
        .flat_map(|route| {
            route
                .segments()
                .into_iter()
                .filter(|segment| !segment.starts_with('{') && *segment != ".well-known")
                .filter(|segment| {
                    !segment.split('-').all(|word| {
                        !word.is_empty() && word.chars().all(|c| c.is_ascii_lowercase() || c.is_ascii_digit())
                    })
                })
                .map(|segment| {
                    format!(
                        "{}: `{segment}` is not lowercase words joined with hyphens (`/forgot-password`)",
                        route.uri
                    )
                })
                .collect::<Vec<_>>()
        })
        .collect()
}

/// Rule 5: a GET handler only reads. `source_of` gives the text of a route's handler.
fn get_problems(routes: &[RouteLine], source_of: impl Fn(&RouteLine) -> Option<String>) -> Vec<String> {
    const WRITING: [&str; 6] = [
        "CreationService",
        "UpdateService",
        "DeletionService",
        "CreationOnBehalfService",
        "UpdateOnBehalfService",
        "DeletionOnBehalfService",
    ];
    let mut problems = Vec::new();
    for route in routes.iter().filter(|route| {
        route.is_get() && !route.handler.starts_with("Closure") && !route.handler.contains("{{closure}}")
    }) {
        // The one GET that must write: another system's redirect back to us. A person's link never ends in `/callback`.
        if route.uri.ends_with("/callback") {
            continue;
        }
        let Some(text) = source_of(route) else {
            problems.push(format!(
                "GET {}: the source of `{}` was not found",
                route.uri, route.handler
            ));
            continue;
        };
        let code: String = text
            .lines()
            .filter(|line| !line.trim_start().starts_with("//"))
            .collect::<Vec<_>>()
            .join("\n");
        for word in code
            .split(|c: char| !c.is_alphanumeric() && c != '_')
            .filter(|word| !word.is_empty())
        {
            if WRITING.iter().any(|suffix| word.ends_with(suffix)) {
                problems.push(format!(
                    "GET {}: its handler uses `{word}`, a service that changes something. A GET only calls query services and data views (a link preview or a crawler may open it): make it a POST, PUT or DELETE",
                    route.uri
                ));
            }
        }
    }
    problems
}

fn handler_files(dir: &Path, found: &mut Vec<PathBuf>) {
    let Ok(entries) = fs::read_dir(dir) else { return };
    for entry in entries.flatten() {
        let path = entry.path();
        if path.is_dir() {
            handler_files(&path, found);
        } else if path.extension().is_some_and(|ext| ext == "rs")
            && path
                .parent()
                .is_some_and(|parent| parent.ends_with("handlers/web") || parent.ends_with("handlers/api"))
        {
            found.push(path);
        }
    }
}

/// The source of a web or API handler: `show::show` is `handlers/web/show.rs`; when two modules have one, the registered
/// route names the module (`car::role_handlers::web::index::index`).
fn handler_source(route: &RouteLine) -> Option<String> {
    let parts: Vec<_> = route.handler.split("::").collect();
    let file = format!("{}.rs", parts.get(parts.len().checked_sub(2)?)?);
    let module = parts
        .iter()
        .position(|part| *part == "role_handlers")
        .and_then(|index| index.checked_sub(1))
        .map(|index| parts[index]);
    let mut files = Vec::new();
    handler_files(Path::new("src/modules"), &mut files);
    let mut candidates: Vec<_> = files
        .into_iter()
        .filter(|path| path.file_name().is_some_and(|name| name.to_string_lossy() == file))
        .collect();
    if candidates.len() > 1 {
        candidates.retain(|path| module.is_some_and(|module| path.to_string_lossy().contains(&format!("/{module}/"))));
    }
    if candidates.len() > 1
        && let Some(kind) = parts.iter().find(|part| **part == "web" || **part == "api")
    {
        candidates.retain(|path| path.to_string_lossy().contains(&format!("/handlers/{kind}/")));
    }
    if candidates.len() == 1 {
        fs::read_to_string(&candidates[0]).ok()
    } else {
        None
    }
}

/// Handlers receive the actor the junction resolved, as a parameter: a handler behind a junction that resolves one declares `Actor`,
/// and a handler behind one that does not (the public areas) never does, since there is nothing to hand it.
fn actor_problems(routes: &[RouteLine], source_of: impl Fn(&RouteLine) -> Option<String>) -> Vec<String> {
    let mut problems = Vec::new();
    for route in routes
        .iter()
        .filter(|route| !route.handler.contains("{{closure}}") && route.handler != "Closure")
    {
        let resolves = route.own_stack().iter().any(|name| {
            matches!(
                *name,
                "require_signed_in" | "require_signed_in_on_mobile" | "resolve_bearer_actor"
            )
        });
        let Some(text) = source_of(route) else { continue };
        let takes_actor = text.contains("actor: Actor") || text.contains("_actor: Actor");
        if resolves && !takes_actor {
            problems.push(format!(
                "{:?} {}: its junction resolves the actor and its handler does not take it: declare `actor: Actor`, and act through an on-behalf service",
                route.methods, route.uri
            ));
        }
        if !resolves && takes_actor {
            problems.push(format!(
                "{:?} {}: its handler asks for an `Actor` but no junction above it resolves one (it would answer 500): a public handler has no actor to take",
                route.methods, route.uri
            ));
        }
    }
    problems
}

fn all_problems(routes: &[RouteLine]) -> Vec<String> {
    [
        area_problems(routes),
        mixing_problems(routes),
        scoped_id_problems(routes),
        spelling_problems(routes),
        get_problems(routes, handler_source),
        actor_problems(routes, handler_source),
    ]
    .concat()
}

// ---- the application's own routes

#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn the_registered_routes_form_a_tree_of_funnels(app: Application) {
    let routes = lines_of(&app);
    let web = routes.iter().filter(|route| route.is_web()).count();
    assert!(web > 40, "the test saw only {web} web routes");
    let problems = all_problems(&routes);
    assert!(
        problems.is_empty(),
        "the routes break the tree:\n{}",
        problems.join("\n")
    );
}

#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn every_other_route_is_in_exactly_one_space_with_its_whole_stack(app: Application) {
    let mut problems = Vec::new();
    for route in lines_of(&app).iter().filter(|route| !route.is_web()) {
        let stack = route.own_stack();
        let ok = matches!(
            stack.as_slice(),
            ["Throttle"]
                // A route that receives a file: the framework refuses a body over 2 MB with a 413 before the handler runs, so a route that takes more raises it
                // with `LimitBody`, once, in its barrel (`docs/paths.md`, rule 11).
                | ["Throttle", "LimitBody"]
                | ["Throttle", "resolve_bearer_actor"]
                | ["Throttle", "ValidateOrigin"]
                | ["Throttle", "verify_webhook_signature"]
                | [
                    "Throttle",
                    "ValidateOrigin",
                    "ReorderJsonAccept",
                    "ValidateMcpHeaders",
                    "AddWwwAuthenticateHeader",
                    "resolve_bearer_actor",
                ]
        );
        if !ok {
            problems.push(format!(
                "{:?} {}: stack {stack:?} is not a space's whole stack (the spaces are listed in `every_other_route_is_in_exactly_one_space_with_its_whole_stack`, in tests/modules/support/modules/runtime/modules/web_areas/route_tree.rs; add one there and to docs/paths.md only with a reason)",
                route.methods, route.uri
            ));
        }
    }
    assert!(problems.is_empty(), "routes outside a space:\n{}", problems.join("\n"));
}

// ---- each rule fails on its fixture

const APP: [&str; 2] = ["require_signed_in", "in_app_shell"];
const PUBLIC: [&str; 2] = ["Throttle", "in_public_shell"];

fn clean() -> Vec<RouteLine> {
    vec![
        RouteLine::web(&["GET"], "/", "Closure", &PUBLIC),
        RouteLine::web(&["GET"], "/auth/sign-in", "sign_in_page::sign_in_page", &PUBLIC),
        RouteLine::web(&["GET"], "/app/cars", "index::index", &APP),
        RouteLine::web(&["GET"], "/app/cars/create", "create::create", &APP),
        RouteLine::web(&["GET"], "/app/cars/{car}", "show::show", &APP),
        RouteLine::web(&["GET"], "/app/cars/{car}/edit", "edit::edit", &APP),
        RouteLine::web(&["POST"], "/app/cars/{car}/archive", "archive::archive", &APP),
        RouteLine::web(
            &["GET"],
            "/app/projects/{project}/tasks/{scoped_task}",
            "task::task",
            &APP,
        ),
        RouteLine::web(
            &["GET"],
            "/mobile/app/cars",
            "mobile_index::mobile_index",
            &["in_mobile_shell", "require_signed_in_on_mobile"],
        ),
    ]
}

fn mentions(problems: &[String], text: &str) -> bool {
    problems.iter().any(|problem| problem.contains(text))
}

#[test]
fn the_fixture_with_nothing_wrong_passes_every_route_rule() {
    let routes = clean();
    assert!(area_problems(&routes).is_empty(), "{:?}", area_problems(&routes));
    assert!(mixing_problems(&routes).is_empty(), "{:?}", mixing_problems(&routes));
    assert!(scoped_id_problems(&routes).is_empty());
    assert!(spelling_problems(&routes).is_empty());
    assert!(get_problems(&routes, |_| Some("CarQueryOnBehalfService::new(&actor)".to_owned())).is_empty());
}

#[test]
fn a_route_under_app_without_the_sign_in_check_fails() {
    let mut routes = clean();
    routes.push(RouteLine::web(
        &["GET"],
        "/app/bikes",
        "index::index",
        &["in_app_shell"],
    ));
    assert!(mentions(&area_problems(&routes), "missing [\"require_signed_in\"]"));
}

#[test]
fn a_route_with_an_extra_middleware_of_its_own_fails() {
    let mut routes = clean();
    routes.push(RouteLine::web(
        &["GET"],
        "/app/bikes",
        "index::index",
        &["require_signed_in", "in_app_shell", "Throttle"],
    ));
    assert!(mentions(&area_problems(&routes), "extra [\"Throttle\"]"));
}

#[test]
fn a_public_route_inside_a_signed_in_area_fails() {
    let mut routes = clean();
    routes.push(RouteLine::web(
        &["GET"],
        "/mobile/app/open",
        "open::open",
        &["in_mobile_shell"],
    ));
    assert!(mentions(&area_problems(&routes), "/mobile/app/open"));
}

#[test]
fn a_feature_directly_under_an_area_or_the_root_fails() {
    let mut routes = clean();
    routes.push(RouteLine::web(&["GET"], "/mobile/cars", "x::x", &["in_mobile_shell"]));
    routes.push(RouteLine::web(&["GET"], "/cars", "y::y", &PUBLIC));
    let problems = area_problems(&routes);
    assert!(mentions(&problems, "directly under /mobile only"));
    assert!(mentions(&problems, "a feature at the root"));
}

#[test]
fn a_level_that_mixes_a_fixed_word_with_a_parameter_fails() {
    let mut routes = clean();
    routes.push(RouteLine::web(&["GET"], "/app/cars/export", "export::export", &APP));
    assert!(mentions(&mixing_problems(&routes), "/app/cars: a level that mixes"));
}

#[test]
fn two_parameters_without_the_scoped_marker_fail() {
    let mut routes = clean();
    routes.push(RouteLine::web(
        &["GET"],
        "/app/projects/{project}/tasks/{task}",
        "task::task",
        &APP,
    ));
    assert!(mentions(&scoped_id_problems(&routes), "{task}"));
}

#[test]
fn a_path_that_is_not_lowercase_with_hyphens_fails() {
    let mut routes = clean();
    routes.push(RouteLine::web(&["GET"], "/app/forgotPassword", "x::x", &APP));
    routes.push(RouteLine::web(&["GET"], "/app/forgot_password", "y::y", &APP));
    let problems = spelling_problems(&routes);
    assert!(mentions(&problems, "forgotPassword"));
    assert!(mentions(&problems, "forgot_password"));
}

#[test]
fn a_handler_behind_a_junction_without_an_actor_parameter_fails_and_so_does_a_public_one_with() {
    let routes = vec![
        RouteLine::web(&["GET"], "/app/cars", "index::index", &APP),
        RouteLine::web(&["GET"], "/auth/sign-in", "sign_in_page::sign_in_page", &PUBLIC),
    ];
    let without = actor_problems(&routes, |_| Some("pub async fn index() -> Page {}".to_owned()));
    assert!(mentions(
        &without,
        "/app/cars: its junction resolves the actor and its handler does not take it"
    ));
    let with = actor_problems(&routes, |_| Some("pub async fn x(actor: Actor) -> Page {}".to_owned()));
    assert!(mentions(
        &with,
        "/auth/sign-in: its handler asks for an `Actor` but no junction"
    ));
    assert!(!mentions(&with, "/app/cars"));
}

#[test]
fn a_get_handler_that_calls_a_writing_service_fails() {
    let routes = clean();
    let problems = get_problems(&routes, |_| {
        Some("CarDeletionOnBehalfService::new(&actor).delete(id)".to_owned())
    });
    assert!(mentions(&problems, "CarDeletionOnBehalfService"));
    // The one exception, another system's redirect back to us, is a rule about the path and not a list of handlers.
    let callback = vec![RouteLine::web(
        &["GET"],
        "/auth/sign-in/oidc/{provider}/callback",
        "callback::callback",
        &[],
    )];
    assert!(get_problems(&callback, |_| Some("OidcSignInCreationOnBehalfService".to_owned())).is_empty());
}
