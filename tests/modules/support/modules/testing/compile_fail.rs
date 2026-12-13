//! Rules the compiler enforces. Each file in `tests/compile_fail/` breaks one and must fail to
//! compile with the error beside it (`.stderr`). Regenerate after an intended change with
//! `TRYBUILD=overwrite cargo test --test modules compile_fail`.

#[test]
fn the_compiler_refuses_what_the_rules_forbid() {
    let cases = trybuild::TestCases::new();
    cases.compile_fail("tests/modules/support/modules/testing/compile_fail/*.rs");
}
