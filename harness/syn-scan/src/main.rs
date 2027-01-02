//! Reads `{"files":[{"path":..,"text":..}]}` on stdin and prints, per file, what a check may ask of Rust:
//! functions, calls, paths, uses, types, impls, attributes, string literals and the like, each with its line.
//! Comments never show up; a macro's tokens are read as tokens, so a word in a string is never mistaken for code.

use proc_macro2::{TokenStream, TokenTree};
use quote::ToTokens;
use serde::{Deserialize, Serialize};
use std::io::Read;
use syn::spanned::Spanned;
use syn::visit::{self, Visit};

#[derive(Deserialize)]
struct Input {
    files: Vec<Source>,
}

#[derive(Deserialize)]
struct Source {
    path: String,
    text: String,
}

#[derive(Serialize, Default)]
struct Facts {
    #[serde(skip_serializing_if = "Option::is_none")]
    error: Option<String>,
    fns: Vec<Fn>,
    calls: Vec<Call>,
    paths: Vec<Located>,
    /// Struct literals: `Name { .. }`.
    literals: Vec<Located>,
    uses: Vec<Use>,
    fields: Vec<Field>,
    types: Vec<Type>,
    impls: Vec<Impl>,
    attrs: Vec<Attr>,
    /// Every attribute anywhere (items, fields, expressions, the file's own `#![..]`), with its line.
    all_attrs: Vec<Attr>,
    strings: Vec<Str>,
    concats: Vec<Concat>,
    mods: Vec<Mod>,
    consts: Vec<Const>,
    /// The items written directly in the file, with their visibility as written (`pub`, `pub(in crate::a)`, or empty).
    items: Vec<Item>,
    /// Every visibility written anywhere (`pub(crate)` on a field included).
    visibilities: Vec<Visibility>,
}

#[derive(Serialize)]
struct Item {
    line: usize,
    kind: &'static str,
    name: String,
    vis: String,
    is_async: bool,
}

#[derive(Serialize)]
struct Visibility {
    line: usize,
    text: String,
}

#[derive(Serialize)]
struct Located {
    line: usize,
    path: String,
    in_test: bool,
}

#[derive(Serialize)]
struct Param {
    name: String,
    ty: String,
}

#[derive(Serialize)]
struct Fn {
    name: String,
    line: usize,
    public: bool,
    is_async: bool,
    params: Vec<Param>,
    ret: Option<String>,
    /// The type or trait impl the function sits in, if any.
    owner: Option<String>,
    trait_name: Option<String>,
    attrs: Vec<String>,
    in_test: bool,
}

#[derive(Serialize)]
struct Call {
    line: usize,
    /// `method` (`x.name()`), `path` (`a::b()`) or `macro` (`name!()`).
    kind: &'static str,
    name: String,
    path: String,
    /// What the receiver of a method call is made of: `["CarService::new", "delete"]` for `CarService::new(&a).delete(id)`.
    chain: Vec<String>,
    /// For a macro: the idents before its first string literal (a log's fields), and every string literal inside.
    leading: Vec<String>,
    /// String literals: a macro's, or those given directly as a call's arguments.
    strings: Vec<String>,
    /// The paths used inside the arguments (a macro's idents).
    args: Vec<String>,
    function: Option<String>,
    in_test: bool,
}

#[derive(Serialize)]
/// `public` is a plain `pub use`, not `pub(crate)` or `pub(in ..)`.
struct Use {
    line: usize,
    path: String,
    public: bool,
    in_test: bool,
}

#[derive(Serialize)]
struct Field {
    line: usize,
    /// `actor` for `actor.id`, or `self.actor` for `self.actor.id`, when the receiver is one plain name or a field of one.
    receiver: Option<String>,
    member: String,
    /// Called as a method, `x.member()`, or only read.
    called: bool,
    in_test: bool,
}

#[derive(Serialize)]
struct Member {
    name: String,
    ty: String,
}

#[derive(Serialize)]
struct Type {
    kind: &'static str,
    name: String,
    line: usize,
    public: bool,
    attrs: Vec<Attr>,
    derives: Vec<String>,
    fields: Vec<Member>,
    variants: Vec<String>,
}

#[derive(Serialize)]
struct Impl {
    line: usize,
    trait_name: Option<String>,
    self_ty: String,
}

#[derive(Serialize, Clone)]
struct Attr {
    line: usize,
    name: String,
    tokens: String,
    /// The item it sits on: `fn name`, `struct Name`, `impl Type`, `mod name`, `use`, `const NAME`.
    target: String,
}

#[derive(Serialize)]
struct Str {
    line: usize,
    value: String,
    in_test: bool,
}

#[derive(Serialize)]
struct Concat {
    line: usize,
    left: String,
}

#[derive(Serialize)]
struct Mod {
    line: usize,
    name: String,
    public: bool,
    inline: bool,
}

#[derive(Serialize)]
struct Const {
    line: usize,
    name: String,
    ty: String,
    value: Option<String>,
}

fn text<T: ToTokens>(node: &T) -> String {
    let raw = node.to_token_stream().to_string();
    // Tokens print with a space around punctuation; paths read better without.
    raw.replace(" :: ", "::")
        .replace(":: ", "::")
        .replace(" ::", "::")
        .replace(" < ", "<")
        .replace(" > ", ">")
}

fn is_public(vis: &syn::Visibility) -> bool {
    !matches!(vis, syn::Visibility::Inherited)
}

fn attr_name(attr: &syn::Attribute) -> String {
    text(attr.path())
}

fn attr_tokens(attr: &syn::Attribute) -> String {
    match &attr.meta {
        syn::Meta::Path(_) => String::new(),
        syn::Meta::List(list) => list.tokens.to_string(),
        syn::Meta::NameValue(pair) => text(&pair.value),
    }
}

fn is_test_attr(attr: &syn::Attribute) -> bool {
    let name = attr_name(attr);
    name == "test"
        || name.ends_with("::test")
        || (name == "cfg" && attr_tokens(attr).split(',').any(|part| part.trim() == "test"))
}

/// Idents before the first string literal, and every string literal, among a macro's tokens.
fn scan_tokens(
    stream: TokenStream,
    leading: &mut Vec<String>,
    strings: &mut Vec<String>,
    idents: &mut Vec<String>,
    seen_literal: &mut bool,
) {
    for token in stream {
        match token {
            TokenTree::Group(group) => scan_tokens(group.stream(), leading, strings, idents, seen_literal),
            TokenTree::Ident(ident) => {
                idents.push(ident.to_string());
                if !*seen_literal {
                    leading.push(ident.to_string());
                }
            }
            TokenTree::Literal(literal) => {
                let raw = literal.to_string();
                if let Ok(syn::Lit::Str(string)) = syn::parse_str::<syn::Lit>(&raw) {
                    *seen_literal = true;
                    strings.push(string.value());
                }
            }
            _ => {}
        }
    }
}

#[derive(Default)]
struct Scan {
    facts: Facts,
    tests: usize,
    functions: Vec<String>,
    owner: Option<(String, Option<String>)>,
}

impl Scan {
    fn in_test(&self) -> bool {
        self.tests > 0
    }

    fn record_attrs(&mut self, attrs: &[syn::Attribute], target: &str) {
        for attr in attrs {
            self.facts.attrs.push(Attr {
                line: attr.span().start().line,
                name: attr_name(attr),
                tokens: attr_tokens(attr),
                target: target.to_string(),
            });
        }
    }

    fn chain_of(&self, expr: &syn::Expr, chain: &mut Vec<String>) {
        match expr {
            syn::Expr::MethodCall(call) => {
                self.chain_of(&call.receiver, chain);
                chain.push(call.method.to_string());
            }
            syn::Expr::Call(call) => {
                if let syn::Expr::Path(path) = &*call.func {
                    chain.push(text(&path.path));
                } else {
                    self.chain_of(&call.func, chain);
                }
            }
            syn::Expr::Path(path) => chain.push(text(&path.path)),
            syn::Expr::Field(field) => {
                self.chain_of(&field.base, chain);
                chain.push(member_name(&field.member));
            }
            syn::Expr::Reference(reference) => self.chain_of(&reference.expr, chain),
            syn::Expr::Paren(paren) => self.chain_of(&paren.expr, chain),
            syn::Expr::Await(wait) => self.chain_of(&wait.base, chain),
            syn::Expr::Try(attempt) => self.chain_of(&attempt.expr, chain),
            _ => {}
        }
    }

    fn located(&self, line: usize, path: String) -> Located {
        Located {
            line,
            path,
            in_test: self.in_test(),
        }
    }
}

#[derive(Default)]
struct PathsIn(Vec<String>);

impl<'ast> Visit<'ast> for PathsIn {
    fn visit_path(&mut self, node: &'ast syn::Path) {
        self.0.push(text(node));
        visit::visit_path(self, node);
    }
}

fn args_of<'a>(args: impl Iterator<Item = &'a syn::Expr>) -> (Vec<String>, Vec<String>) {
    let mut strings = Vec::new();
    let mut paths = PathsIn::default();
    for arg in args {
        if let syn::Expr::Lit(syn::ExprLit {
            lit: syn::Lit::Str(string),
            ..
        }) = arg
        {
            strings.push(string.value());
        }
        paths.visit_expr(arg);
    }
    (strings, paths.0)
}

fn member_name(member: &syn::Member) -> String {
    match member {
        syn::Member::Named(ident) => ident.to_string(),
        syn::Member::Unnamed(index) => index.index.to_string(),
    }
}

fn flatten_use(tree: &syn::UseTree, prefix: String, out: &mut Vec<String>) {
    match tree {
        syn::UseTree::Path(path) => flatten_use(&path.tree, format!("{prefix}{}::", path.ident), out),
        syn::UseTree::Name(name) => out.push(format!("{prefix}{}", name.ident)),
        syn::UseTree::Rename(rename) => out.push(format!("{prefix}{}", rename.ident)),
        syn::UseTree::Glob(_) => out.push(format!("{prefix}*")),
        syn::UseTree::Group(group) => {
            for item in &group.items {
                flatten_use(item, prefix.clone(), out);
            }
        }
    }
}

impl<'ast> Visit<'ast> for Scan {
    fn visit_visibility(&mut self, node: &'ast syn::Visibility) {
        if !matches!(node, syn::Visibility::Inherited) {
            self.facts.visibilities.push(Visibility {
                line: node.span().start().line,
                text: text(node),
            });
        }
        visit::visit_visibility(self, node);
    }

    fn visit_attribute(&mut self, node: &'ast syn::Attribute) {
        self.facts.all_attrs.push(Attr {
            line: node.span().start().line,
            name: attr_name(node),
            tokens: attr_tokens(node),
            target: String::new(),
        });
        visit::visit_attribute(self, node);
    }

    fn visit_item_mod(&mut self, node: &'ast syn::ItemMod) {
        self.record_attrs(&node.attrs, &format!("mod {}", node.ident));
        self.facts.mods.push(Mod {
            line: node.span().start().line,
            name: node.ident.to_string(),
            public: is_public(&node.vis),
            inline: node.content.is_some(),
        });
        let test = node.attrs.iter().any(is_test_attr);
        self.tests += test as usize;
        visit::visit_item_mod(self, node);
        self.tests -= test as usize;
    }

    fn visit_item_use(&mut self, node: &'ast syn::ItemUse) {
        self.record_attrs(&node.attrs, "use");
        let mut paths = Vec::new();
        flatten_use(
            &node.tree,
            if node.leading_colon.is_some() {
                "::".into()
            } else {
                String::new()
            },
            &mut paths,
        );
        for path in paths {
            self.facts.uses.push(Use {
                line: node.span().start().line,
                path,
                public: matches!(node.vis, syn::Visibility::Public(_)),
                in_test: self.in_test(),
            });
        }
    }

    fn visit_item_fn(&mut self, node: &'ast syn::ItemFn) {
        self.function(&node.attrs, &node.vis, &node.sig, None, None);
        let test = node.attrs.iter().any(is_test_attr);
        self.tests += test as usize;
        self.functions.push(node.sig.ident.to_string());
        visit::visit_item_fn(self, node);
        self.functions.pop();
        self.tests -= test as usize;
    }

    fn visit_impl_item_fn(&mut self, node: &'ast syn::ImplItemFn) {
        let owner = self.owner.clone();
        self.function(
            &node.attrs,
            &node.vis,
            &node.sig,
            owner.as_ref().map(|o| o.0.clone()),
            owner.and_then(|o| o.1),
        );
        let test = node.attrs.iter().any(is_test_attr);
        self.tests += test as usize;
        self.functions.push(node.sig.ident.to_string());
        visit::visit_impl_item_fn(self, node);
        self.functions.pop();
        self.tests -= test as usize;
    }

    fn visit_item_impl(&mut self, node: &'ast syn::ItemImpl) {
        let self_ty = text(&*node.self_ty);
        let trait_name = node.trait_.as_ref().map(|(_, path, _)| text(path));
        self.record_attrs(&node.attrs, &format!("impl {self_ty}"));
        self.facts.impls.push(Impl {
            line: node.span().start().line,
            trait_name: trait_name.clone(),
            self_ty: self_ty.clone(),
        });
        let before = self.owner.replace((self_ty, trait_name));
        let test = node.attrs.iter().any(is_test_attr);
        self.tests += test as usize;
        visit::visit_item_impl(self, node);
        self.tests -= test as usize;
        self.owner = before;
    }

    fn visit_item_struct(&mut self, node: &'ast syn::ItemStruct) {
        let target = format!("struct {}", node.ident);
        self.record_attrs(&node.attrs, &target);
        let fields = node
            .fields
            .iter()
            .enumerate()
            .map(|(index, field)| Member {
                name: field
                    .ident
                    .as_ref()
                    .map(|i| i.to_string())
                    .unwrap_or_else(|| index.to_string()),
                ty: text(&field.ty),
            })
            .collect();
        self.push_type("struct", &node.ident, &node.vis, &node.attrs, fields, vec![]);
        visit::visit_item_struct(self, node);
    }

    fn visit_item_enum(&mut self, node: &'ast syn::ItemEnum) {
        self.record_attrs(&node.attrs, &format!("enum {}", node.ident));
        let variants = node.variants.iter().map(|v| v.ident.to_string()).collect();
        let fields = node
            .variants
            .iter()
            .flat_map(|v| v.fields.iter())
            .enumerate()
            .map(|(index, field)| Member {
                name: field
                    .ident
                    .as_ref()
                    .map(|i| i.to_string())
                    .unwrap_or_else(|| index.to_string()),
                ty: text(&field.ty),
            })
            .collect();
        self.push_type("enum", &node.ident, &node.vis, &node.attrs, fields, variants);
        visit::visit_item_enum(self, node);
    }

    fn visit_item_const(&mut self, node: &'ast syn::ItemConst) {
        self.record_attrs(&node.attrs, &format!("const {}", node.ident));
        let value = match &*node.expr {
            syn::Expr::Lit(syn::ExprLit {
                lit: syn::Lit::Str(string),
                ..
            }) => Some(string.value()),
            _ => None,
        };
        self.facts.consts.push(Const {
            line: node.span().start().line,
            name: node.ident.to_string(),
            ty: text(&*node.ty),
            value,
        });
        visit::visit_item_const(self, node);
    }

    fn visit_impl_item_const(&mut self, node: &'ast syn::ImplItemConst) {
        let value = match &node.expr {
            syn::Expr::Lit(syn::ExprLit {
                lit: syn::Lit::Str(string),
                ..
            }) => Some(string.value()),
            _ => None,
        };
        self.facts.consts.push(Const {
            line: node.span().start().line,
            name: node.ident.to_string(),
            ty: text(&node.ty),
            value,
        });
        visit::visit_impl_item_const(self, node);
    }

    fn visit_expr_method_call(&mut self, node: &'ast syn::ExprMethodCall) {
        let mut chain = Vec::new();
        self.chain_of(&node.receiver, &mut chain);
        let (strings, args) = args_of(node.args.iter());
        self.facts.calls.push(Call {
            line: node.method.span().start().line,
            kind: "method",
            name: node.method.to_string(),
            path: node.method.to_string(),
            chain,
            leading: vec![],
            strings,
            args,
            function: self.functions.last().cloned(),
            in_test: self.in_test(),
        });
        visit::visit_expr_method_call(self, node);
    }

    fn visit_expr_call(&mut self, node: &'ast syn::ExprCall) {
        if let syn::Expr::Path(path) = &*node.func {
            let name = path
                .path
                .segments
                .last()
                .map(|s| s.ident.to_string())
                .unwrap_or_default();
            let (strings, args) = args_of(node.args.iter());
            self.facts.calls.push(Call {
                line: path.span().start().line,
                kind: "path",
                name,
                path: text(&path.path),
                chain: vec![],
                leading: vec![],
                strings,
                args,
                function: self.functions.last().cloned(),
                in_test: self.in_test(),
            });
        }
        visit::visit_expr_call(self, node);
    }

    fn visit_macro(&mut self, node: &'ast syn::Macro) {
        let mut leading = Vec::new();
        let mut strings = Vec::new();
        let mut idents = Vec::new();
        let mut seen = false;
        scan_tokens(node.tokens.clone(), &mut leading, &mut strings, &mut idents, &mut seen);
        let path = text(&node.path);
        self.facts.calls.push(Call {
            line: node.path.span().start().line,
            kind: "macro",
            name: node
                .path
                .segments
                .last()
                .map(|s| s.ident.to_string())
                .unwrap_or_default(),
            path,
            chain: vec![],
            leading,
            strings,
            args: idents,
            function: self.functions.last().cloned(),
            in_test: self.in_test(),
        });
        visit::visit_macro(self, node);
    }

    fn visit_expr_field(&mut self, node: &'ast syn::ExprField) {
        let receiver = match &*node.base {
            syn::Expr::Path(path) if path.path.segments.len() == 1 => Some(text(&path.path)),
            // `self.actor` for `self.actor.id`: one name kept in a field of one plain name.
            syn::Expr::Field(inner) => match &*inner.base {
                syn::Expr::Path(path) if path.path.segments.len() == 1 => {
                    Some(format!("{}.{}", text(&path.path), member_name(&inner.member)))
                }
                _ => None,
            },
            _ => None,
        };
        self.facts.fields.push(Field {
            line: node.member.span().start().line,
            receiver,
            member: member_name(&node.member),
            called: false,
            in_test: self.in_test(),
        });
        visit::visit_expr_field(self, node);
    }

    fn visit_expr_struct(&mut self, node: &'ast syn::ExprStruct) {
        let located = self.located(node.span().start().line, text(&node.path));
        self.facts.literals.push(located);
        visit::visit_expr_struct(self, node);
    }

    fn visit_path(&mut self, node: &'ast syn::Path) {
        let located = self.located(node.span().start().line, text(node));
        self.facts.paths.push(located);
        visit::visit_path(self, node);
    }

    fn visit_expr_lit(&mut self, node: &'ast syn::ExprLit) {
        if let syn::Lit::Str(string) = &node.lit {
            self.facts.strings.push(Str {
                line: node.span().start().line,
                value: string.value(),
                in_test: self.in_test(),
            });
        }
        visit::visit_expr_lit(self, node);
    }

    fn visit_expr_binary(&mut self, node: &'ast syn::ExprBinary) {
        if matches!(node.op, syn::BinOp::Add(_))
            && let syn::Expr::Lit(syn::ExprLit {
                lit: syn::Lit::Str(string),
                ..
            }) = &*node.left
        {
            self.facts.concats.push(Concat {
                line: node.span().start().line,
                left: string.value(),
            });
        }
        visit::visit_expr_binary(self, node);
    }
}

impl Scan {
    fn function(
        &mut self,
        attrs: &[syn::Attribute],
        vis: &syn::Visibility,
        sig: &syn::Signature,
        owner: Option<String>,
        trait_name: Option<String>,
    ) {
        self.record_attrs(attrs, &format!("fn {}", sig.ident));
        let params = sig
            .inputs
            .iter()
            .map(|input| match input {
                syn::FnArg::Receiver(receiver) => Param {
                    name: "self".into(),
                    ty: text(receiver),
                },
                syn::FnArg::Typed(typed) => Param {
                    name: text(&*typed.pat),
                    ty: text(&*typed.ty),
                },
            })
            .collect();
        let ret = match &sig.output {
            syn::ReturnType::Default => None,
            syn::ReturnType::Type(_, ty) => Some(text(&**ty)),
        };
        self.facts.fns.push(Fn {
            name: sig.ident.to_string(),
            line: sig.ident.span().start().line,
            public: is_public(vis),
            is_async: sig.asyncness.is_some(),
            params,
            ret,
            owner,
            trait_name,
            attrs: attrs.iter().map(attr_name).collect(),
            in_test: self.in_test() || attrs.iter().any(is_test_attr),
        });
    }

    fn push_type(
        &mut self,
        kind: &'static str,
        ident: &syn::Ident,
        vis: &syn::Visibility,
        attrs: &[syn::Attribute],
        fields: Vec<Member>,
        variants: Vec<String>,
    ) {
        let mut derives = Vec::new();
        for attr in attrs {
            if attr_name(attr) == "derive" {
                derives.extend(
                    attr_tokens(attr)
                        .split(',')
                        .map(|d| d.trim().to_string())
                        .filter(|d| !d.is_empty()),
                );
            }
        }
        let attrs = attrs
            .iter()
            .map(|attr| Attr {
                line: attr.span().start().line,
                name: attr_name(attr),
                tokens: attr_tokens(attr),
                target: format!("{kind} {ident}"),
            })
            .collect();
        self.facts.types.push(Type {
            kind,
            name: ident.to_string(),
            line: ident.span().start().line,
            public: is_public(vis),
            attrs,
            derives,
            fields,
            variants,
        });
    }
}

fn top_level(item: &syn::Item) -> Option<Item> {
    let (kind, name, vis, is_async) = match item {
        syn::Item::Fn(node) => (
            "fn",
            node.sig.ident.to_string(),
            text(&node.vis),
            node.sig.asyncness.is_some(),
        ),
        syn::Item::Struct(node) => ("struct", node.ident.to_string(), text(&node.vis), false),
        syn::Item::Enum(node) => ("enum", node.ident.to_string(), text(&node.vis), false),
        syn::Item::Trait(node) => ("trait", node.ident.to_string(), text(&node.vis), false),
        syn::Item::Type(node) => ("type", node.ident.to_string(), text(&node.vis), false),
        syn::Item::Const(node) => ("const", node.ident.to_string(), text(&node.vis), false),
        syn::Item::Static(node) => ("static", node.ident.to_string(), text(&node.vis), false),
        syn::Item::Mod(node) => ("mod", node.ident.to_string(), text(&node.vis), false),
        _ => return None,
    };
    Some(Item {
        line: item.span().start().line,
        kind,
        name,
        vis,
        is_async,
    })
}

fn main() {
    let mut input = String::new();
    std::io::stdin().read_to_string(&mut input).expect("stdin");
    let input: Input = serde_json::from_str(&input).expect("input json");
    let mut output = serde_json::Map::new();
    for source in input.files {
        let facts = match syn::parse_file(&source.text) {
            Ok(file) => {
                let mut scan = Scan::default();
                for item in &file.items {
                    if let Some(found) = top_level(item) {
                        scan.facts.items.push(found);
                    }
                }
                scan.visit_file(&file);
                scan.facts
            }
            Err(error) => Facts {
                error: Some(error.to_string()),
                ..Facts::default()
            },
        };
        output.insert(source.path, serde_json::to_value(facts).expect("facts"));
    }
    println!("{}", serde_json::Value::Object(output));
}
