import { describe, expect, it } from 'vitest';
import { matchPickerName } from './pickerMatch';

describe('matchPickerName', () => {
    it('leaves the name whole when nothing is searched', () => {
        expect(matchPickerName('Nordlys', '')).toEqual([{ text: 'Nordlys', matched: false }]);
        expect(matchPickerName('Nordlys', '   ')).toEqual([{ text: 'Nordlys', matched: false }]);
    });

    it('marks the match and ignores case', () => {
        expect(matchPickerName('Nordlys Biler', 'LYS')).toEqual([
            { text: 'Nord', matched: false },
            { text: 'lys', matched: true },
            { text: ' Biler', matched: false },
        ]);
    });

    it('matches Østerlund for oster, ignoring accents on letters that do not decompose', () => {
        expect(matchPickerName('Østerlund', 'oster')).toEqual([
            { text: 'Øster', matched: true },
            { text: 'lund', matched: false },
        ]);
    });

    it('matches decomposable accents in both directions', () => {
        expect(matchPickerName('Café Zürich', 'cafe')[0]).toEqual({ text: 'Café', matched: true });
        expect(matchPickerName('Cafe', 'café')[0]).toEqual({ text: 'Cafe', matched: true });
    });

    it('marks the whole of a letter that folds into two', () => {
        expect(matchPickerName('Ærø', 'ae')).toEqual([
            { text: 'Æ', matched: true },
            { text: 'rø', matched: false },
        ]);
    });

    it('marks each word of a multi-word search', () => {
        expect(matchPickerName('Nordlys Biler ApS', 'bil nord')).toEqual([
            { text: 'Nord', matched: true },
            { text: 'lys ', matched: false },
            { text: 'Bil', matched: true },
            { text: 'er ApS', matched: false },
        ]);
    });

    it('marks nothing when the search does not match', () => {
        expect(matchPickerName('Nordlys', 'xyz')).toEqual([{ text: 'Nordlys', matched: false }]);
    });
});
