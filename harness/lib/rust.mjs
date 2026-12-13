import { filesWith, read, stripRustComments } from './files.mjs';
import { moduleOfFile } from './modules.mjs';
import { bare, lastSegment, rustFacts } from './rust-facts.mjs';

/** Every Rust file of the app's modules, with comments blanked and line numbers kept. */
export function moduleSources(root) {
    const facts = rustFacts(root, ['src/modules']);
    return filesWith(root, 'src/modules', ['.rs']).map((file) => {
        const owner = moduleOfFile(file);
        return {
            file,
            facts: facts.get(file),
            text: stripRustComments(read(root, file)),
            module: owner?.module,
            /** The role folder the file sits in (`services`), or undefined for a file at the module's root. */
            role: owner && owner.rest.length > 1 ? owner.rest[0] : undefined,
            /** The path below the module: `['services', 'on_behalf', 'x.rs']`. */
            rest: owner?.rest ?? [],
        };
    });
}

/** The text between the brace that opens at `openIndex` and its match, or to the end. */
export function braceSpan(text, openIndex) {
    let depth = 0;
    for (let index = openIndex; index < text.length; index += 1) {
        if (text[index] === '{') depth += 1;
        else if (text[index] === '}') {
            depth -= 1;
            if (depth === 0) return [openIndex, index];
        }
    }
    return [openIndex, text.length];
}

/** The [start, end] spans of every block that starts with `header` (a regex) and a brace. */
export function blocksOf(text, header) {
    const spans = [];
    for (const match of text.matchAll(
        new RegExp(`${header.source}[^{;]*\\{`, header.flags.includes('g') ? header.flags : `${header.flags}g`),
    )) {
        spans.push(braceSpan(text, match.index + match[0].length - 1));
    }
    return spans;
}

export function inside(spans, index) {
    return spans.some(([start, end]) => index > start && index < end);
}

/** Whether a file is an entry point: a handler or a middleware. */
export function isEntryPoint(file) {
    return /\/(handlers|middleware)\//.test(file);
}

/** Whether the call at `index` is made on a service or data view (`CarDeletionOnBehalfService::new(&a).delete(id)`), not on a model or a query. */
export function onAService(text, index) {
    const start = Math.max(text.lastIndexOf(';', index), text.lastIndexOf('{', index), text.lastIndexOf('}', index));
    return /\b\w*(?:Service|DataView)\b/.test(text.slice(start + 1, index));
}

/** Whether the call was made on a service or data view (`CarDeletionOnBehalfService::new(&a).delete(id)`), not on a model or a query. */
export function calledOnAService(call) {
    return call.chain.some((part) =>
        bare(part)
            .split('::')
            .some((name) => /(?:Service|DataView)$/.test(name)),
    );
}

/** The writes a call makes through a model or the query builder: `create!(..)`, `.delete(..)`, `Model::destroy(..)`. */
export function modelWrite(call, methods = ['delete', 'destroy', 'insert', 'upsert']) {
    if (call.kind === 'macro' && ['create', 'update', 'row'].includes(call.name)) return `${call.name}!(`;
    // A request's extensions are not a table.
    if (call.kind === 'method' && methods.includes(call.name) && !call.chain.includes('extensions_mut'))
        return `.${call.name}(`;
    if (call.kind === 'path' && call.name === 'destroy' && call.path.includes('::')) return '::destroy(';
    return undefined;
}

export { bare, lastSegment };
