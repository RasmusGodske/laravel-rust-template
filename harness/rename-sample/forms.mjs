// The forms of a name, for renaming the sample module (`Car`, `cars`, `car_id`, `/app/cars`, "Create car") to the project's own thing.

const VOWELS = /^[aeiou]/i;

/** The words of a name written in words (`knowledge base`), snake case (`knowledge_base`), kebab case (`knowledge-base`) or Pascal/camel case (`KnowledgeBase`). */
export function wordsOf(name) {
    const spaced = String(name)
        .trim()
        .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
        .replace(/[_\-\s]+/g, ' ');
    const words = spaced
        .split(' ')
        .filter(Boolean)
        .map((word) => word.toLowerCase());
    if (words.length === 0 || words.some((word) => !/^[a-z][a-z0-9]*$/.test(word)))
        throw new Error(`"${name}" is not a name: use letters and digits in words, like "invoice" or "knowledge base"`);
    return words;
}

/** The English plural of a noun: `invoice` → `invoices`, `box` → `boxes`, `category` → `categories`, `person` → `people` is not guessed: say `--plural`. */
export function pluralOf(word) {
    if (/[^aeiou]y$/.test(word)) return `${word.slice(0, -1)}ies`;
    if (/(s|x|z|ch|sh)$/.test(word)) return `${word}es`;
    return `${word}s`;
}

const pascal = (words) => words.map((word) => word[0].toUpperCase() + word.slice(1)).join('');
const camel = (words) => words[0] + pascal(words.slice(1));

/** Every form of one name. */
function formsOfWords(words) {
    return {
        snake: words.join('_'),
        kebab: words.join('-'),
        pascal: pascal(words),
        camel: camel(words),
        screaming: words.join('_').toUpperCase(),
        // What a person reads: `knowledge base`, and `Knowledge base` at the start of a sentence or a label.
        label: words.join(' '),
        capital: `${words[0][0].toUpperCase()}${words[0].slice(1)}${words.length > 1 ? ` ${words.slice(1).join(' ')}` : ''}`,
    };
}

/**
 * The singular and plural forms the sample is renamed to. `name` is the singular in words; `plural` (optional) is the plural in words, else the last word gets an
 * English plural.
 */
export function namesFor(name, plural) {
    const singular = wordsOf(name);
    const pluralWords = plural ? wordsOf(plural) : [...singular.slice(0, -1), pluralOf(singular[singular.length - 1])];
    return { singular: formsOfWords(singular), plural: formsOfWords(pluralWords) };
}

/** `a car` → `an invoice`: the article before a label follows the label's first sound (by its first letter). */
export function articleFor(label) {
    return VOWELS.test(label) ? 'an' : 'a';
}
