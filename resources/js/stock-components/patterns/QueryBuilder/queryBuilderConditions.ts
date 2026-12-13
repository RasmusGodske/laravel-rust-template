import type { QueryBuilderConditions, QueryBuilderCondition, QueryBuilderMoney } from './queryBuilderTypes';

const comparisons = (criteria: string): QueryBuilderCondition[] => [
    { value: '=', label: 'Equals', criteria },
    { value: '!=', label: 'Not equals', criteria },
    { value: '<=', label: '=<', criteria },
    { value: '>=', label: '>=', criteria },
    { value: '<', label: '<', criteria },
    { value: '>', label: '>', criteria },
];

/** The conditions every field type offers unless the host passes its own. */
export const defaultQueryBuilderConditions: QueryBuilderConditions = {
    string: [
        { value: '=', label: 'Equals', criteria: 'text' },
        { value: '!=', label: 'Not equals', criteria: 'text' },
        { value: 'LIKE', label: 'Contains', criteria: 'text' },
        { value: 'NLIKE', label: 'Not contains', criteria: 'text' },
    ],
    decimal: comparisons('number'),
    integer: comparisons('integer'),
    datetime: [
        { value: 'within', label: 'Within', criteria: 'datetime', shape: 'range' },
        { value: '>', label: 'After', criteria: 'datetime', shape: 'point' },
        { value: '<', label: 'Before', criteria: 'datetime', shape: 'point' },
    ],
    date: [
        { value: 'within', label: 'Within', criteria: 'date', shape: 'range' },
        { value: '>', label: 'After', criteria: 'date', shape: 'point' },
        { value: '<', label: 'Before', criteria: 'date', shape: 'point' },
    ],
    select: [
        { value: '=', label: 'Equals', criteria: 'select_option' },
        { value: '!=', label: 'Not equals', criteria: 'select_option' },
    ],
    boolean: [{ value: '=', label: 'Equals', criteria: 'boolean' }],
    money: comparisons('money'),
};

/** The condition that means "any of several currencies" rather than an amount. */
export const MONEY_IN_CONDITION = 'in';

/** An empty money value for a condition: an amount in a currency, or a list of currencies for `in`. */
export function emptyMoney(condition: string, defaultCurrency: string): QueryBuilderMoney {
    return condition === MONEY_IN_CONDITION
        ? { type: 'money', amount: null, currency: null, currencies: [] }
        : { type: 'money', amount: null, currency: defaultCurrency, currencies: null };
}

/**
 * The criteria a rule starts with after its field or condition changed to `kind`.
 * What the old builder did, kind by kind; a kind not listed starts empty.
 */
export function initialCriteria(kind: string | null | undefined, defaultCurrency: string): unknown {
    switch (kind) {
        case 'boolean':
            return true;
        case 'text':
            return '';
        case 'number':
        case 'integer':
            return 0;
        case 'money':
            return { type: 'money', amount: null, currency: defaultCurrency, currencies: null };
        default:
            return null;
    }
}
