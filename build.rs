use std::fmt::Write as _;
use std::path::{Path, PathBuf};

/// Every `translations/<language>.ftl` under `src/modules`, found by walking the tree.
fn translation_files(dir: &Path, found: &mut Vec<PathBuf>) {
    let Ok(entries) = std::fs::read_dir(dir) else { return };
    let mut entries: Vec<_> = entries.flatten().map(|entry| entry.path()).collect();
    entries.sort();
    for path in entries {
        if path.is_dir() {
            if path.file_name().is_some_and(|name| name == "translations") {
                let mut files: Vec<_> = std::fs::read_dir(&path)
                    .into_iter()
                    .flatten()
                    .flatten()
                    .map(|f| f.path())
                    .collect();
                files.sort();
                found.extend(
                    files
                        .into_iter()
                        .filter(|file| file.extension().is_some_and(|ext| ext == "ftl")),
                );
            } else {
                translation_files(&path, found);
            }
        }
    }
}

/// The translation files are compiled into the binary, so the image needs no files beside it.
fn embed_translations() {
    let root = PathBuf::from(std::env::var("CARGO_MANIFEST_DIR").expect("cargo sets it"));
    let mut files = Vec::new();
    translation_files(&root.join("src/modules"), &mut files);
    let mut code = String::from("pub const EMBEDDED_TRANSLATIONS: &[(&str, &str)] = &[\n");
    for file in files {
        let language = file.file_stem().and_then(|stem| stem.to_str()).unwrap_or_default();
        writeln!(
            code,
            "    ({language:?}, include_str!({:?})),",
            file.display().to_string()
        )
        .expect("writing to a string");
    }
    code.push_str("];\n");
    let out = PathBuf::from(std::env::var("OUT_DIR").expect("cargo sets it")).join("translations.rs");
    std::fs::write(out, code).expect("the build writes into OUT_DIR");
    println!("cargo::rerun-if-changed=src/modules");
}

fn main() {
    embed_translations();
    println!("cargo::rerun-if-changed=database/migrations");
    println!("cargo::rerun-if-changed=database/schema");
    // The version is set by the release pipeline, never typed: a build outside it says so.
    for (name, fallback) in [("APP_VERSION", "0.0.0-dev"), ("APP_COMMIT", "unknown")] {
        println!("cargo::rerun-if-env-changed={name}");
        let value = std::env::var(name).ok().filter(|value| !value.is_empty());
        println!("cargo::rustc-env={name}={}", value.as_deref().unwrap_or(fallback));
    }
}
