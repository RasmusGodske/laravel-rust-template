// Another module's models are private: importing one does not compile.
use app::modules::car::model::Car;

fn main() {
    let _ = std::any::type_name::<Car>();
}
