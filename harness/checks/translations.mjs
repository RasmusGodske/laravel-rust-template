import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { FluentResource } from '@fluent/bundle';
import { filesWith, lineOf, problem, read } from '../lib/files.mjs';
import { SOURCE_LANGUAGE, keysOf, translationPlaces } from '../lib/translations.mjs';

export const meta = {
    rule: 'R35',
    name: 'translations',
    summary:
        "every module (and the stock components) keeps its texts in `translations/<language>.ftl`: English exists, every language has exactly the keys of English with the same variables, every key starts with its owner's path and is unique, every key a page or the backend asks for exists, and no key is left that nothing asks for",
    fix: 'add the missing key to every language (an agent writes them all in one run), or remove the key nothing uses; `docs/translations.md` has the steps. Then run `npm run types:generate`',
};

const LANGUAGE = /^[a-z]{2,3}(-[A-Z]{2})?$/;

/** The text of each message of a Fluent file by key (its lines up to the next message). */
function blocks(source) {
    const lines = source.split('\n');
    const found = {};
    let key = null;
    for (const line of lines) {
        const match = /^([A-Za-z][A-Za-z0-9_-]*)\s*=/.exec(line);
        if (match) {
            key = match[1];
            found[key] = line;
        } else if (key && /^\s/.test(line)) found[key] += `\n${line}`;
        else key = null;
    }
    return found;
}

/** The variables a message uses (`$name`). */
const variablesOf = (text) => [...new Set([...text.matchAll(/\$([A-Za-z][A-Za-z0-9_-]*)/g)].map((m) => m[1]))].sort();

/** Every key a file asks for: `t('key')` in the frontend, a quoted key in a call of the backend's translation service. */
function usedKeys(root) {
    const used = [];
    const front = filesWith(root, 'resources/js', ['.vue', '.ts']).filter(
        (file) => !file.includes('/generated/') && !file.endsWith('.generated.ts') && !file.endsWith('.test.ts'),
    );
    for (const file of front) {
        const text = read(root, file);
        for (const match of text.matchAll(/\bt\(\s*(?:[^'"`)]*?\?\s*)?['"]([a-z][a-z0-9-]*-[a-z0-9-]+)['"]/g))
            used.push({ key: match[1], file, line: lineOf(text, match.index) });
        for (const match of text.matchAll(/:\s*t?\(?\s*['"]([a-z][a-z0-9]*(?:-[a-z0-9]+)+)['"]/g))
            used.push({ key: match[1], file, line: lineOf(text, match.index), loose: true });
    }
    const back = filesWith(root, 'src', ['.rs']);
    for (const file of back) {
        const text = read(root, file);
        for (const match of text.matchAll(
            /translation_key\(\s*"([a-z][a-z0-9-]+)"|\btext(?:_now)?\([^)]*?"([a-z][a-z0-9]*(?:-[a-z0-9]+)+)"/g,
        ))
            used.push({ key: match[1] ?? match[2], file, line: lineOf(text, match.index) });
    }
    return used;
}

/** Whether a key appears, quoted, anywhere a person or program could ask for it. */
function mentioned(root, key, own) {
    const files = [
        ...filesWith(root, 'resources/js', ['.vue', '.ts']).filter(
            (f) => !f.includes('/generated/') && !f.endsWith('.generated.ts'),
        ),
        ...filesWith(root, 'src', ['.rs', '.ftl']),
        ...filesWith(root, 'tests', ['.rs', '.ts']),
    ];
    const needle = [`'${key}'`, `"${key}"`, `\`${key}\``];
    return files.some((file) => !own.includes(file) && needle.some((n) => read(root, file).includes(n)));
}

export function run(root) {
    const problems = [];
    const places = translationPlaces(root);
    const seen = new Map();
    const allKeys = new Set();
    for (const place of places) {
        const source = place.languages[SOURCE_LANGUAGE];
        const ownFiles = Object.values(place.files);
        if (source === undefined) {
            problems.push(
                problem(
                    place.folder,
                    0,
                    `has no ${SOURCE_LANGUAGE}.ftl: English is the source every language is measured against`,
                ),
            );
            continue;
        }
        const reference = blocks(source);
        const referenceKeys = Object.keys(reference);
        for (const [language, text] of Object.entries(place.languages)) {
            const file = place.files[language];
            if (!LANGUAGE.test(language))
                problems.push(problem(file, 0, `\`${language}\` is not a language tag (\`en\`, \`da\`, \`pt-BR\`)`));
            const parsed = new FluentResource(text);
            const own = blocks(text);
            const messages = parsed.body.filter((entry) => entry.id && !entry.id.startsWith('-')).length;
            if (messages !== Object.keys(own).length)
                problems.push(
                    problem(
                        file,
                        0,
                        `a message in it is not valid Fluent (${messages} of ${Object.keys(own).length} messages parse)`,
                    ),
                );
            for (const { key, line } of keysOf(text)) {
                if (!key.startsWith(`${place.prefix}-`))
                    problems.push(
                        problem(
                            file,
                            line,
                            `the key \`${key}\` must start with its owner's path: \`${place.prefix}-\``,
                        ),
                    );
                if (language === SOURCE_LANGUAGE) {
                    if (seen.has(key))
                        problems.push(
                            problem(file, line, `the key \`${key}\` is also in ${seen.get(key)}: keys are unique`),
                        );
                    seen.set(key, file);
                    allKeys.add(key);
                }
                if (language !== SOURCE_LANGUAGE && !(key in reference))
                    problems.push(
                        problem(
                            file,
                            line,
                            `\`${key}\` is in ${language} but not in ${SOURCE_LANGUAGE}: remove it, or add it to English`,
                        ),
                    );
            }
            if (language === SOURCE_LANGUAGE) continue;
            for (const key of referenceKeys) {
                if (!(key in own))
                    problems.push(
                        problem(file, 0, `the key \`${key}\` is missing in ${language} (it is in ${SOURCE_LANGUAGE})`),
                    );
                else if (variablesOf(own[key]).join() !== variablesOf(reference[key]).join())
                    problems.push(
                        problem(
                            file,
                            0,
                            `\`${key}\` uses the variables ${variablesOf(own[key]).join(', ') || 'none'} in ${language} but ${variablesOf(reference[key]).join(', ') || 'none'} in ${SOURCE_LANGUAGE}`,
                        ),
                    );
            }
        }
        // No key left that nothing asks for.
        for (const { key, line } of keysOf(source))
            if (!mentioned(root, key, ownFiles) && !generatedOnly(root, key))
                problems.push(
                    problem(
                        place.files[SOURCE_LANGUAGE],
                        line,
                        `\`${key}\` is not used anywhere: remove it from every language`,
                    ),
                );
    }
    // Every key asked for exists.
    for (const use of usedKeys(root)) {
        if (use.loose) continue;
        if (!allKeys.has(use.key))
            problems.push(problem(use.file, use.line, `the key \`${use.key}\` is not in any translation file`));
    }
    return problems;
}

/** Keys the generated files hold are not "use". */
function generatedOnly() {
    return false;
}
