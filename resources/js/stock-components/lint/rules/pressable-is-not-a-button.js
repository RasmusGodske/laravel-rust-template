/**
 * `Pressable` is a native button with no look of its own: the caller's classes draw it. It exists for an element that is pressable
 * but is not drawn as a button (a row, a chip, a fold header, a handle). It must not become a way round the look of a `Button`, so:
 *
 *  - a `<Pressable>` carries a `class` (or `:class`): without one it is a bare browser button, which is a `Button` that forgot to say so;
 *  - its classes do not spell a Button's own look: the filled variants (`bg-brand-gradient`, `bg-destructive`, `bg-secondary`), the
 *    outline recipe (`border` with `bg-background` and `shadow-xs`) or a Button size (`h-9 px-4 py-2`, `h-8 px-3`, `h-10 px-6`).
 *    Something that should look like a button is a `Button`.
 *
 * Which `Pressable` is checked is decided by where it is imported from (the stock components), never by the tag name alone.
 * What a `:class` computes at run time cannot be read, so only its literal strings are checked.
 */
const FILLED_LOOK = /(?:^|\s)(?:bg-brand-gradient|bg-destructive|bg-secondary|bg-primary)(?=\s|$)/;
const OUTLINE_LOOK = classes =>
    /(?:^|\s)border(?=\s|$)/.test(classes) && /(?:^|\s)bg-background(?=\s|$)/.test(classes) && /(?:^|\s)shadow-xs(?=\s|$)/.test(classes);
const BUTTON_SIZES = [
    /(?:^|\s)h-9(?=\s)[\s\S]*(?:^|\s)px-4(?=\s|$)[\s\S]*(?:^|\s)py-2(?=\s|$)/,
    /(?:^|\s)h-8(?=\s)[\s\S]*(?:^|\s)px-3(?=\s|$)/,
    /(?:^|\s)h-10(?=\s)[\s\S]*(?:^|\s)px-6(?=\s|$)/,
];

/** The literal class text of a `class` or `:class` attribute: its strings, whatever surrounds them. */
function literalClasses(attribute) {
    if (!attribute.directive) return attribute.value?.value ?? '';
    const strings = [];
    const walk = node => {
        if (!node || typeof node !== 'object') return;
        if (node.type === 'Literal' && typeof node.value === 'string') strings.push(node.value);
        if (node.type === 'TemplateElement') strings.push(node.value.cooked ?? '');
        for (const key of Object.keys(node)) {
            if (key === 'parent' || key === 'loc' || key === 'range') continue;
            const child = node[key];
            if (Array.isArray(child)) child.forEach(walk);
            else if (child && typeof child === 'object' && typeof child.type === 'string') walk(child);
        }
    };
    walk(attribute.value?.expression);

    return strings.join(' ');
}

/** @type {import('eslint').Rule.RuleModule} */
export default {
    meta: {
        type: 'problem',
        docs: { description: 'A Pressable is drawn by its own classes and never looks like a Button' },
        schema: [],
        messages: {
            noClass: '<Pressable> has no look of its own: give it the classes that draw it. Something that should look like a button is a <Button>.',
            looksLikeButton:
                'These classes spell the look of a Button ({{ found }}). Something that should look like a button is a <Button>; a Pressable is for a row, a chip or a handle that has its own look.',
        },
    },
    create(context) {
        const parser = context.sourceCode.parserServices;
        if (!parser?.defineTemplateBodyVisitor) return {};
        const pressables = new Set();

        const script = {
            ImportDeclaration(node) {
                const source = String(node.source.value);
                if (source !== '@/stock-components/primitives/Pressable' && !/(^|\/)primitives\/Pressable(\/index)?(\.ts)?$/.test(source)) return;
                for (const specifier of node.specifiers) {
                    if (specifier.type === 'ImportSpecifier' && (specifier.imported.name ?? specifier.imported.value) === 'Pressable')
                        pressables.add(specifier.local.name);
                }
            },
        };

        return parser.defineTemplateBodyVisitor(
            {
                VElement(node) {
                    const name = node.rawName.includes('-')
                        ? node.rawName.replace(/(^|-)(\w)/g, (_, __, letter) => letter.toUpperCase())
                        : node.rawName;
                    if (!pressables.has(name)) return;

                    const classAttributes = node.startTag.attributes.filter(attribute =>
                        attribute.directive
                            ? attribute.key.name.name === 'bind' && attribute.key.argument?.name === 'class'
                            : attribute.key.name === 'class',
                    );
                    if (classAttributes.length === 0) {
                        context.report({ node: node.startTag, messageId: 'noClass' });

                        return;
                    }
                    const classes = classAttributes.map(literalClasses).join(' ');
                    const filled = classes.match(FILLED_LOOK);
                    const found = filled
                        ? filled[0].trim()
                        : OUTLINE_LOOK(classes)
                          ? 'border bg-background shadow-xs'
                          : BUTTON_SIZES.some(size => size.test(`${classes} `))
                            ? 'a Button size'
                            : null;
                    if (found !== null) context.report({ node: classAttributes[0], messageId: 'looksLikeButton', data: { found } });
                },
            },
            script,
        );
    },
};
