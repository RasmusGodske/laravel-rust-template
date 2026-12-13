import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { filesWith, lineOf, problem, read } from '../lib/files.mjs';

export const meta = {
    rule: 'R5',
    name: 'design-tokens',
    summary:
        'pages and components colour with semantic tokens only: no raw palette classes, no token the theme does not have',
    fix: 'use a semantic token (bg-surface, text-muted-foreground...) from stock-components/styles/tokens.css; add the token there if the theme lacks it',
};

const PALETTE =
    'slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose';
const COLOR_UTILITIES =
    'bg|text|border|ring|ring-offset|fill|stroke|from|to|via|divide|outline|decoration|accent|caret|shadow|placeholder';
const RAW = new RegExp(
    `(?<![\\w-])(?:[a-z-]+:)*(?:${COLOR_UTILITIES})-(?:${PALETTE})-\\d{2,3}(?:/\\d+)?(?![\\w-])`,
    'g',
);
const RAW_BASIC =
    /(?<![\w-])(?:[a-z-]+:)*(?:bg|text|border|ring|fill|stroke|from|to|via|divide|outline|decoration|accent|caret|shadow)-(?:white|black)(?:\/\d+)?(?![\w-])/g;
/** Classes that start like a colour utility but are sizes, alignments or other settings. */
const NOT_COLORS = new Set(
    [
        'bg:auto cover contain center top bottom left right none fixed local scroll clip origin repeat no-repeat gradient-to-t gradient-to-b gradient-to-r gradient-to-l blend',
        'text:xs sm base lg xl 2xl 3xl 4xl 5xl 6xl 7xl 8xl 9xl left center right justify start end wrap nowrap balance pretty ellipsis clip',
        'border:0 2 4 8 solid dashed dotted double none hidden collapse separate spacing x y t b l r s e',
        'ring:0 1 2 4 8 inset offset',
        'shadow:xs sm md lg xl 2xl inner none',
        'outline:0 1 2 4 8 none hidden dashed dotted double offset',
        'divide:x y 0 2 4 8 solid dashed dotted double none reverse',
        'decoration:solid double dotted dashed wavy auto from-font 0 1 2 4 8 clone slice',
        'stroke:0 1 2 none',
        'fill:none',
        'accent:auto',
        'caret:auto',
    ].flatMap((entry) => {
        const [prefix, words] = entry.split(':');
        return words.split(' ').map((word) => `${prefix}-${word}`);
    }),
);

function tokens(root) {
    const file = 'resources/js/stock-components/styles/tokens.css';
    if (!existsSync(join(root, file))) return null;
    return new Set([...read(root, file).matchAll(/--color-([a-z0-9-]+)\s*:/g)].map((match) => match[1]));
}

export function run(root) {
    const problems = [];
    const known = tokens(root);
    const files = filesWith(root, 'resources/js', ['.vue', '.ts']).filter(
        // The stock components' own copies are guarded by the registry's checks; these are the project's own files.
        (file) =>
            !file.includes('/generated/') &&
            !file.startsWith('resources/js/stock-components/') &&
            !/\.(test|spec)\.ts$/.test(file),
    );
    for (const file of files) {
        const text = read(root, file);
        for (const pattern of [RAW, RAW_BASIC]) {
            for (const match of text.matchAll(pattern))
                problems.push(
                    problem(file, lineOf(text, match.index), `raw palette class \`${match[0]}\`: use a semantic token`),
                );
        }
        if (!known) continue;
        // Only class="..." strings and :class bindings are read, so a prose sentence is not mistaken for a class.
        for (const attribute of text.matchAll(/(?:class|:class|className)\s*=\s*(["'`])([\s\S]*?)\1/g)) {
            for (const token of attribute[2].split(/\s+/)) {
                const utility =
                    /^(?:[a-z-]+:)*(bg|text|border|ring|fill|stroke|from|to|via|divide|outline|decoration|accent|caret|shadow)-([a-z][a-z0-9-]*)(?:\/\d+)?$/.exec(
                        token,
                    );
                if (!utility || RAW.test(token) || new RegExp(`^(${PALETTE})-\\d`).test(utility[2])) continue;
                RAW.lastIndex = 0;
                if (
                    NOT_COLORS.has(`${utility[1]}-${utility[2]}`) ||
                    /^(?:\d|\[|offset-|gradient-)/.test(utility[2]) ||
                    ['transparent', 'current', 'inherit', 'white', 'black'].includes(utility[2])
                )
                    continue;
                if (!known.has(utility[2]))
                    problems.push(
                        problem(
                            file,
                            lineOf(text, attribute.index),
                            `\`${token}\`: the theme has no colour token \`${utility[2]}\``,
                        ),
                    );
            }
        }
    }
    return problems;
}
