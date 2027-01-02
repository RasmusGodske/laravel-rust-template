// The names of a new page, from the module it is in and the name it is given.

/** The words of a name: `Monthly report`, `monthly_report`, `monthly-report` or `MonthlyReport`. */
export function wordsOf(name) {
    const words = String(name)
        .trim()
        .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
        .split(/[\s_\-]+/)
        .filter(Boolean)
        .map((word) => word.toLowerCase());
    if (words.length === 0 || words.some((word) => !/^[a-z][a-z0-9]*$/.test(word)))
        throw new Error(`"${name}" is not a name: use letters and digits in words, like "summary" or "monthly report"`);
    return words;
}

const pascal = (words) => words.map((word) => word[0].toUpperCase() + word.slice(1)).join('');

/**
 * Every name a page needs. `module` is its module as a path of names (`car`, `identity/user`), `name` the page's name, `path` the address segment it is mounted under (default: the
 * name in kebab case) and `title` what a person reads (default: the name in words).
 */
export function namesFor({ module, name, path, title }) {
    const segments = String(module)
        .split('/')
        .filter((part) => part && part !== 'modules')
        .map((part) => wordsOf(part).join('_'));
    if (segments.length === 0) throw new Error('name the module the page belongs to, like `car` or `identity/user`');
    const words = wordsOf(name);
    const snake = words.join('_');
    const kebab = words.join('-');
    const pascalName = pascal(words);
    const address = path ? wordsOf(path).join('-') : kebab;
    const pageTitle =
        title ??
        `${words[0][0].toUpperCase()}${words[0].slice(1)}${words.length > 1 ? ` ${words.slice(1).join(' ')}` : ''}`;
    return {
        segments,
        snake,
        kebab,
        pascal: pascalName,
        address,
        title: pageTitle,
        // Rust
        moduleDir: `src/modules/${segments.join('/modules/')}`,
        crateModule: `crate::modules::${segments.join('::modules::')}`,
        moduleSnake: segments[segments.length - 1],
        // The page's id for Inertia and the generated type: `car/Summary`, `CarSummary`; `identity/user/Summary`, `IdentityUserSummary`.
        pageId: `${segments.join('/')}/${pascalName}`,
        typeName: `${segments.map((part) => pascal(part.split('_'))).join('')}${pascalName}`,
        viewDataType: `${pascal(segments[segments.length - 1].split('_'))}${pascalName}ViewData`,
        dataViewType: `${pascal(segments[segments.length - 1].split('_'))}${pascalName}DataView`,
        fileStem: `${segments[segments.length - 1]}_${snake}`,
        // Translation keys start with the owner's path.
        keyPrefix: `${segments.join('-').replaceAll('_', '-')}-${kebab}`,
        // Frontend
        domainDir: `resources/js/domain-components/modules/${segments.join('/modules/')}`,
        connectedDir: `resources/js/connected-components/modules/${segments.join('/modules/')}`,
        testsDir: `tests/modules/${segments.join('/modules/')}`,
        importBase: `@/domain-components/modules/${segments.join('/modules/')}`,
        connectedImport: `@/connected-components/modules/${segments.join('/modules/')}`,
    };
}
