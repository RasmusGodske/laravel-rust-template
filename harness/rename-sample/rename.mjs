// Renames the sample module (`car`: `Car`, `cars`, `car_id`, `/app/cars`, "Create car") to the project's own thing, in the text of every file and in the names of files and folders.
// Pure: `renameText` and `renamePath` take the names and return the new text or path; `bin.mjs` reads and writes the files.
import { articleFor } from './forms.mjs';

/** The sample, as the words it is written in. */
export const SAMPLE = { singular: 'car', plural: 'cars', da: { singular: 'bil', plural: 'biler' } };

// A word of the sample as a token, not part of another word: `car` in `car_id`, `CarIndex`, `carIndex`, `/cars`, but not in `card`, `cargo`, `carry`, `Carol`, `scar`.
const LOWER = /(?<![A-Za-z])(cars?)(?![a-z])/g;
const PASCAL = /(?<![A-Z])(Cars?)(?![a-z])/g;
const SCREAMING = /(?<![A-Z])(CARS?)(?![A-Z])/g;

const isWordChar = (char) => char !== undefined && /[A-Za-z0-9]/.test(char);

/** For a match in a line: is it prose (a word among words) and not an identifier? Prose sits in a string, a comment or a sentence, with a space beside it. */
function isProse(line, index, length, kind) {
    const before = line[index - 1];
    const after = line[index + length];
    const spaceBeside = before === ' ' || after === ' ';
    if (!spaceBeside) return false;
    if (kind === 'text') return true; // markdown and translations values: every word is prose
    return insideStringOrComment(line, index);
}

/** Whether `index` in a line of code is inside a quoted string or after `//`, `///`, `*` or `<!--` (a comment). */
function insideStringOrComment(line, index) {
    const trimmed = line.trimStart();
    if (/^(\/\/|\*|\/\*|<!--|#)/.test(trimmed)) return true;
    let quote = null;
    for (let at = 0; at < index; at += 1) {
        const char = line[at];
        if (quote) {
            if (char === '\\') at += 1;
            else if (char === quote) quote = null;
        } else if (char === '"' || char === "'" || char === '`') quote = char;
        else if (char === '/' && line[at + 1] === '/' && line[at - 1] !== ':') return true;
    }
    return quote !== null;
}

function styled(names, plural, style) {
    return (plural ? names.plural : names.singular)[style];
}

/**
 * The new text of a file. `kind` is `text` for markdown and translation files (every word with a space beside it is prose) and `code` for the rest (prose only inside a
 * string or a comment). `da` is `{ singular, plural }` for Danish translation values, or nothing to leave the Danish words alone.
 */
export function renameText(text, names, { kind = 'code', da = null } = {}) {
    text = fleetPhrases(text, names, da);
    const renamed = text
        .split('\n')
        .map((line) => {
            // A line that is about these commands (a row of a table, a sentence of the guide) is the template's own and is not the project's.
            if (/rename-sample|new-page/.test(line)) return line;
            // A translation file: a key (`car-index-cars`) is an identifier, the value after ` = ` is prose.
            if (kind === 'text' && /^[a-z][\w-]*\s*=/.test(line)) {
                const at = line.indexOf('=');
                return identifiers(line.slice(0, at), names, 'code') + '=' + prose(line.slice(at + 1), names, da);
            }
            return kind === 'text' ? prose(line, names, da) : identifiers(line, names, 'code');
        })
        .join('\n');
    return fixArticles(renamed, names);
}

/**
 * The sample's sentences about a fleet are about cars, not about the thing it is renamed to: "Every car in the fleet." becomes "All your invoices.", "looks after the fleet"
 * "looks after the invoices". (The key that holds the first is renamed with it.)
 */
function fleetPhrases(text, names, da) {
    let out = text
        .replaceAll('every-car-in-the-fleet', `all-your-${names.plural.kebab}`)
        .replaceAll('Every car in the fleet', `All your ${names.plural.label}`)
        .replaceAll(' to the fleet', '')
        .replaceAll('the fleet', `the ${names.plural.label}`);
    if (da) out = out.replaceAll('Alle bilerne i flåden', `Alle dine ${da.plural}`);
    return out;
}

function prose(line, names, da) {
    // Inside backticks a word is an identifier (`Car`, `car_id`), so a markdown line is cut at them.
    return line
        .split(/(`[^`\n]*`)/)
        .map((part, index) => {
            if (index % 2 === 1) return identifiers(part, names, 'code');
            let out = replaceWords(part, names, 'text');
            if (da) out = danish(out, da);
            return out;
        })
        .join('');
}

function danish(text, da) {
    return text
        .replace(/\bBiler\b/g, capital(da.plural))
        .replace(/\bbiler\b/g, da.plural)
        .replace(/\bBil\b/g, capital(da.singular))
        .replace(/\bbil\b/g, da.singular);
}

const capital = (word) => word[0].toUpperCase() + word.slice(1);

function identifiers(line, names, kind) {
    return replaceWords(line, names, kind);
}

function replaceWords(line, names, kind) {
    const replaceWith = (pattern, choose) =>
        (line = line.replace(pattern, (match, word, offset) => choose(match, word, offset)));
    const plural = (word) => word.toLowerCase().endsWith('s');
    replaceWith(SCREAMING, (match, word) => styled(names, plural(word), 'screaming'));
    replaceWith(PASCAL, (match, word, offset) => {
        if (isProse(line, offset, word.length, kind))
            return withArticle(line, offset, styled(names, plural(word), 'capital'));
        return styled(names, plural(word), 'pascal');
    });
    replaceWith(LOWER, (match, word, offset) => {
        if (isProse(line, offset, word.length, kind))
            return withArticle(line, offset, styled(names, plural(word), 'label'));
        const before = line[offset - 1];
        const after = line[offset + word.length];
        if (after !== undefined && /[A-Z]/.test(after)) return styled(names, plural(word), 'camel');
        if (before === '-' || before === '/' || after === '-') return styled(names, plural(word), 'kebab');
        return styled(names, plural(word), 'snake');
    });
    return line;
}

function withArticle(line, offset, label) {
    return label;
}

/** `a car` became `a invoice`: the article before a replaced label follows the new word. */
function fixArticles(text, names) {
    let out = text;
    for (const label of new Set([
        names.singular.label,
        names.plural.label,
        names.singular.capital,
        names.plural.capital,
    ])) {
        const right = articleFor(label);
        out = out.replace(
            new RegExp(`\\b([Aa])n? (${label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})(?![A-Za-z])`, 'g'),
            (match, article, word) => {
                const fixed = article === 'A' ? right[0].toUpperCase() + right.slice(1) : right;
                return `${fixed} ${word}`;
            },
        );
    }
    return out;
}

/** The new path of a file or folder: each segment of its name is renamed as an identifier. */
export function renamePath(path, names) {
    return path
        .split('/')
        .map((segment) => replaceWords(segment, names, 'code'))
        .join('/');
}

export { articleFor };
