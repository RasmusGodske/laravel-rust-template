/**
 * Where a search matches a name, for the bold part of a picker row — framework-neutral. No Vue.
 *
 * Matching ignores case and accents the way the server's search does: `oster` matches `Øster`
 * in `Østerlund`. Unicode decomposition alone leaves letters such as Ø and Æ untouched, so
 * those are folded by hand.
 */

type PickerNameSegment = { text: string; matched: boolean };

/** Letters that do not decompose into a base letter and an accent. */
const FOLDED_LETTERS: Record<string, string> = {
    ø: 'o',
    æ: 'ae',
    œ: 'oe',
    ß: 'ss',
    đ: 'd',
    ł: 'l',
    ð: 'd',
    þ: 'th',
};

const COMBINING_MARKS = /[̀-ͯ]/g;

function foldLetter(letter: string): string {
    const lower = letter.toLowerCase();
    return FOLDED_LETTERS[lower] ?? lower.normalize('NFD').replace(COMBINING_MARKS, '');
}

/** The text without case and accents, and for each folded character the index it came from. */
function fold(text: string): { folded: string; sourceIndexes: number[] } {
    let folded = '';
    const sourceIndexes: number[] = [];
    let index = 0;

    for (const letter of text) {
        const foldedLetter = foldLetter(letter);
        for (let position = 0; position < foldedLetter.length; position++) {
            sourceIndexes.push(index);
        }
        folded += foldedLetter;
        index += letter.length;
    }

    return { folded, sourceIndexes };
}

/** The name cut into runs, the runs matching a word of the search marked. Every word marks its first match. */
export function matchPickerName(name: string, query: string): PickerNameSegment[] {
    const words = fold(query)
        .folded.split(/\s+/)
        .filter(word => word !== '');
    if (words.length === 0) {
        return [{ text: name, matched: false }];
    }

    const { folded, sourceIndexes } = fold(name);
    const matchedIndexes = new Set<number>();

    for (const word of words) {
        const start = folded.indexOf(word);
        if (start === -1) {
            continue;
        }
        for (let position = start; position < start + word.length; position++) {
            matchedIndexes.add(sourceIndexes[position]);
        }
    }

    const segments: PickerNameSegment[] = [];
    let index = 0;

    for (const letter of name) {
        const matched = matchedIndexes.has(index);
        const last = segments[segments.length - 1];
        if (last !== undefined && last.matched === matched) {
            last.text += letter;
        } else {
            segments.push({ text: letter, matched });
        }
        index += letter.length;
    }

    return segments;
}
