// Another module's queries are private too.
fn main() {
    let _ = app::modules::car::queries::all();
}
