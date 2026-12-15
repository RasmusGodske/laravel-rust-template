import { describe, it, expect } from 'vitest';
import { defaultQueryBuilderConditions, emptyMoney, initialCriteria } from './queryBuilderConditions';

describe('queryBuilderConditions', () => {
    it('offers every built-in field type at least one condition', () => {
        for (const type of ['string', 'decimal', 'integer', 'date', 'datetime', 'select', 'boolean', 'money']) {
            expect(defaultQueryBuilderConditions[type].length).toBeGreaterThan(0);
        }
    });

    it('starts a money rule in the default currency, or with no currencies picked for `in`', () => {
        expect(emptyMoney('>', 'DKK')).toEqual({ type: 'money', amount: null, currency: 'DKK', currencies: null });
        expect(emptyMoney('in', 'DKK')).toEqual({ type: 'money', amount: null, currency: null, currencies: [] });
    });

    it.each([
        ['boolean', true],
        ['text', ''],
        ['number', 0],
        ['integer', 0],
        ['date', null],
        ['user', null],
        [null, null],
    ])('starts criteria of kind %s as %j', (kind, expected) => {
        expect(initialCriteria(kind, 'EUR')).toEqual(expected);
    });
});
