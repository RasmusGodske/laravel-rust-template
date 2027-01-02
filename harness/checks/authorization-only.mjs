import { problem } from '../lib/files.mjs';
import { bare, lastSegment, moduleSources } from '../lib/rust.mjs';

export const meta = {
    rule: 'R11',
    name: 'authorization-only',
    summary:
        'access is decided in `services/<module>_authorization_service.rs` and asked only by on-behalf services and MCP tools: its functions are `may_<verb>_any_<thing>(actor)` and `may_<verb>_this_<thing>(actor, &thing)` returning `ActionCheck`, never `bool`, never a `could_`/`can_` name, never a sign-in check; business rules are `can_<action>` functions returning `ActionCheck` in the base action service, which runs its own first; on-behalf services combine with `first_refusal`; view data carries `*_check: ActionCheck`, never a `can_*: bool`; base services and data views never ask authorization, nothing else reads the admin flag, and no public service takes a `User` as the one acting',
    fix: 'put the question in `<Module>AuthorizationService` as `may_<verb>_any_<thing>(actor) -> ActionCheck` or `may_<verb>_this_<thing>(actor, &thing) -> ActionCheck`; put rules about the thing itself in `can_<action>(&thing) -> ActionCheck` of the base action service and call `Self::can_<action>` first in the action; combine both in the on-behalf service with `ActionCheck::first_refusal`; give view data `<action>_check: ActionCheck`; leave sign-in to the route group',
};

const AUTHORIZATION = /^[A-Z]\w*AuthorizationService$/;
/** A sign-in is an action too, though it only reads: its `can_` rule may sit in the query service that performs it. */
const ACTION_FILE = /_(?:creation|update|deletion|query)_service\.rs$/;
const ROLES_WITH_RULES = new Set(['services', 'data_views', 'handlers', 'views', 'data', 'models']);
const SIGN_IN_NAMES = new Set(['is_signed_in', 'is_anonymous', 'is_guest', 'Anonymous']);
const SIGN_IN_PATHS = new Set(['Principal::System', 'Principal::Anonymous']);
const WRITING_SERVICE_RULE = /^\w*(?:Creation|Update|Deletion)Service::can_\w+/;

/** Where the flag may be read: the authorization services, where it is stored, how it is shown, and the base services that load it. */
function mayReadFlag({ rest }) {
    return ['models', 'views'].includes(rest[0]) || (rest[0] === 'services' && rest[1] !== 'on_behalf');
}

/** `actor` itself, or the one a data view keeps: `self.actor`. */
const isTheActor = (chain) =>
    (chain.length === 1 && chain[0] === 'actor') || (chain.length === 2 && chain[0] === 'self' && chain[1] === 'actor');

export function run(root) {
    const problems = [];
    for (const source of moduleSources(root)) {
        const { file, facts, rest } = source;
        const role = rest.length > 1 ? rest[0] : undefined;
        if (file.endsWith('/mod.rs') || facts.error) continue;
        const add = (line, message) => problems.push(problem(file, line, message));
        const isOnBehalf = role === 'services' && rest[1] === 'on_behalf';
        const isAuthorization = role === 'services' && rest.length === 2 && file.endsWith('_authorization_service.rs');
        const isWriter = role === 'services' && rest.length === 2 && ACTION_FILE.test(file);
        if (!mayReadFlag(source)) {
            for (const field of facts.fields)
                if (field.member === 'is_admin')
                    add(field.line, 'reads the admin flag outside an authorization service');
        }
        // An authorization service answers; only an on-behalf service (and an MCP tool listing what an actor could use) asks.
        const mayAsk = isOnBehalf || (role === 'handlers' && rest[1] === 'mcp') || isAuthorization;
        if (!mayAsk && ROLES_WITH_RULES.has(role)) {
            for (const found of [...facts.paths, ...facts.uses]) {
                const name = bare(found.path)
                    .split('::')
                    .find((segment) => AUTHORIZATION.test(segment));
                if (!name) continue;
                add(
                    found.line,
                    role === 'services'
                        ? `a base service asks \`${name}\`: base services do not care who asks, the on-behalf service asks authorization`
                        : `\`${name}\` is asked outside an on-behalf service: ask it there and pass the answer on`,
                );
            }
        }
        if (role === 'data_views') {
            for (const field of facts.fields)
                if (field.receiver === 'actor' || field.receiver === 'self.actor')
                    add(
                        field.line,
                        `a data view looks at the actor (\`actor.${field.member}\`): it only passes the actor on to the on-behalf services`,
                    );
            for (const call of facts.calls)
                if (call.kind === 'method' && isTheActor(call.chain))
                    add(
                        call.line,
                        `a data view looks at the actor (\`actor.${call.name}\`): it only passes the actor on to the on-behalf services`,
                    );
        }
        if (role === 'views' || role === 'data') {
            for (const type of facts.types)
                for (const field of type.fields)
                    if (/^can_\w+$/.test(field.name) && field.ty === 'bool')
                        add(
                            type.line,
                            `the field \`${field.name}: bool\` hides why: carry \`<action>_check: ActionCheck\` so the page can show the reason`,
                        );
        }
        if (isAuthorization) {
            const looks = (line, word) =>
                add(
                    line,
                    `an authorization service looks at sign-in (\`${word}\`): whether anyone is signed in is the route group's job`,
                );
            for (const path of facts.paths) {
                const two = bare(path.path).split('::').slice(-2).join('::');
                if (SIGN_IN_PATHS.has(two)) looks(path.line, two);
                else if (SIGN_IN_NAMES.has(lastSegment(path.path))) looks(path.line, lastSegment(path.path));
            }
            for (const call of facts.calls)
                if (call.kind === 'method' && SIGN_IN_NAMES.has(call.name)) looks(call.line, call.name);
        }
        if (role) {
            for (const fn of facts.fns) {
                const { name, line } = fn;
                const returns = fn.ret ?? '';
                const count = fn.params.filter((param) => param.name !== 'self').length;
                if (isAuthorization) {
                    if (/^(?:could|can)_/.test(name))
                        add(
                            line,
                            `\`${name}\` in an authorization service: the questions are \`may_<verb>_any_<thing>(actor)\` and \`may_<verb>_this_<thing>(actor, &thing)\`; \`can_\` rules about the thing itself live in the base action service`,
                        );
                    else if (name.startsWith('may_') && !/^may_\w+?_(?:any|this)_\w+$|^may_\w+_of_this_\w+$/.test(name))
                        add(
                            line,
                            `\`${name}\` does not name its scope: \`may_<verb>_any_<thing>\` or \`may_<verb>_this_<thing>\``,
                        );
                    if (/^(?:bool|Result<bool\b)/.test(returns))
                        add(
                            line,
                            `\`${name}\` returns a bool: an authorization question returns \`ActionCheck\`, so a refusal carries its reason`,
                        );
                    else if (name.startsWith('may_') && !/\bActionCheck\b/.test(returns))
                        add(line, `\`${name}\` must return \`ActionCheck\``);
                    if (/_this_/.test(name) && name.startsWith('may_') && count < 2)
                        add(line, `\`${name}\` asks about one thing: \`(actor, &thing)\``);
                    if (/_any_/.test(name) && name.startsWith('may_') && count > 1)
                        add(line, `\`${name}\` asks about no thing: \`(actor)\` alone`);
                } else if (/^(?:may|could)_/.test(name) && !isOnBehalf) {
                    add(
                        line,
                        `the question \`${name}\` is defined outside an authorization service: it lives in services/<module>_authorization_service.rs`,
                    );
                }
                if (name.startsWith('can_') && !isAuthorization && ROLES_WITH_RULES.has(role)) {
                    if (!isWriter)
                        add(
                            line,
                            `the business rule \`${name}\` is outside a base action service: \`can_<action>\` lives in \`*_creation_service\`, \`*_update_service\` or \`*_deletion_service\``,
                        );
                    else if (!/\bActionCheck\b/.test(returns)) add(line, `\`${name}\` must return \`ActionCheck\``);
                }
                if (isOnBehalf && name.endsWith('_check') && !/\bActionCheck\b/.test(returns))
                    add(line, `\`${name}\` is a check: it returns \`ActionCheck\``);
            }
        }
        const rule = facts.fns.find((fn) => fn.name.startsWith('can_'));
        if (isWriter && rule && !facts.paths.some((path) => /^Self::can_\w+/.test(bare(path.path))))
            add(
                rule.line,
                'the action does not call its own `Self::can_*` rule: it runs first, so no caller, a job included, can skip it',
            );
        if (isOnBehalf) {
            const asked = facts.paths.find((path) => WRITING_SERVICE_RULE.test(bare(path.path)));
            if (asked && !facts.calls.some((call) => call.name === 'first_refusal'))
                add(
                    asked.line,
                    'an on-behalf service asks a business rule but does not combine it with authorization: use `ActionCheck::first_refusal([...])`',
                );
        }
        for (const fn of facts.fns) {
            if (!fn.public) continue;
            const acting = fn.params.some(
                (param) =>
                    /^(?:actor|by|performer|principal|acting\w*)$/.test(param.name) &&
                    /^&?(?:mut)?(?:User|Authenticated<User>)$/.test(
                        param.ty.replace(/\s+/g, '').replace(/^&mut/, '&mut'),
                    ),
            );
            if (acting && !fn.params.some((param) => /\bActor\b/.test(param.ty)))
                add(fn.line, 'a public service takes a User as the one acting: take an Actor');
        }
    }
    return problems;
}
