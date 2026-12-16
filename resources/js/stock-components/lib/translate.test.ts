import { describe, expect, it } from 'vitest';
import { collectSources, createTranslator, directionOf } from './translate';

const sources = collectSources({
    one: { translationSources: { en: 'a-title = Cars\na-count = { $count ->\n    [one] { $count } car\n   *[other] { $count } cars\n}', da: 'a-title = Biler\na-count = { $count ->\n    [one] { $count } bil\n   *[other] { $count } biler\n}' } },
    two: { translationSources: { en: 'b-only-english = Only English' } },
});

describe('createTranslator', () => {
    it('speaks the language, with its own plural forms', () => {
        const da = createTranslator('da', sources);
        expect(da('a-title')).toBe('Biler');
        expect(da('a-count', { count: 1 })).toBe('1 bil');
        expect(da('a-count', { count: 3 })).toBe('3 biler');
    });

    it('reads a regional tag as its language, and falls back to English, then to the key', () => {
        const da = createTranslator('da-DK', sources);
        expect(da('a-title')).toBe('Biler');
        expect(da('b-only-english')).toBe('Only English');
        expect(da('c-nobody-has-it')).toBe('c-nobody-has-it');
    });

    it('uses a language with other plural forms by its own rules', () => {
        const pl = createTranslator('pl', { en: sources.en ?? [], pl: ['x-many = { $count ->\n    [one] jeden\n    [few] kilka\n    [many] wiele\n   *[other] inne\n}'] });
        expect(pl('x-many', { count: 1 })).toBe('jeden');
        expect(pl('x-many', { count: 3 })).toBe('kilka');
        expect(pl('x-many', { count: 5 })).toBe('wiele');
    });
});

describe('directionOf', () => {
    it('reads Arabic, Hebrew, Persian and Urdu from the right, everything else from the left', () => {
        expect(directionOf('ar')).toBe('rtl');
        expect(directionOf('he-IL')).toBe('rtl');
        expect(directionOf('da-DK')).toBe('ltr');
    });
});
