import { problem } from '../lib/files.mjs';
import { lastSegment, moduleSources } from '../lib/rust.mjs';

export const meta = {
    rule: 'R6',
    name: 'ambient-actor',
    summary: 'nothing below the handler looks up the signed-in user: the actor is passed in',
    fix: 'take an `Actor` parameter in the service and let the handler pass the one its extractor built',
};

/** The extractors that read the signed-in user, always with a type argument (`WebArea::Auth` is a variant, not one). */
const EXTRACTORS = new Set(['Authenticated', 'Auth']);
const NAMES = new Set(['Session', 'AUTHORIZATION']);
const METHODS = new Set(['user', 'authenticated', 'session', 'bearer_token']);

/** Only the authentication module reads who is signed in, from the session or a token, once, at a junction. The web shell reads the session for the one-time message only. */
const ALLOWED = [/^src\/modules\/(?:\w+\/modules\/)*authentication\//, /^src\/modules\/web_shell\//];

export function run(root) {
    const problems = [];
    for (const { file, facts } of moduleSources(root)) {
        if (ALLOWED.some((pattern) => pattern.test(file)) || facts.error) continue;
        const found = (line, what) =>
            problems.push(problem(file, line, `looks up the signed-in user (${what}): take an Actor instead`));
        for (const path of facts.paths) {
            const name = lastSegment(path.path);
            const generic = path.path.replace(/\s+/g, '').includes('<');
            if (NAMES.has(name) || (EXTRACTORS.has(name) && generic)) found(path.line, name);
        }
        for (const call of facts.calls) {
            if (call.kind === 'method' && METHODS.has(call.name)) found(call.line, `.${call.name}(`);
            if (call.kind === 'path' && call.name === 'actor_of') found(call.line, 'actor_of(');
        }
        for (const field of facts.fields)
            if (field.receiver === 'request' && field.member === 'user') found(field.line, 'request.user');
    }
    return problems;
}
