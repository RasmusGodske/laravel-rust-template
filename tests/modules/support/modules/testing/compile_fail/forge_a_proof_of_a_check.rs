// A proof that a check was made cannot be forged: the type has a field only the module that makes the check can write, so no other module can build one. (`#[non_exhaustive]`
// only seals a type against other crates, not other modules; a `()` field trips `clippy::manual_non_exhaustive`; `PhantomData<()>` in a `pub(in module)` field does neither.)
mod access {
    use std::marker::PhantomData;

    pub struct Access {
        pub(in crate::access) _sealed: PhantomData<()>,
    }

    pub fn check(allowed: bool) -> Option<Access> {
        allowed.then(|| Access { _sealed: PhantomData })
    }
}

fn forge() -> access::Access {
    access::Access {
        _sealed: std::marker::PhantomData,
    }
}

fn main() {
    let _ = forge();
    let _ = access::check(true);
}
