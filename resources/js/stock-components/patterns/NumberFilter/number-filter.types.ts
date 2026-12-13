/**
 * Shared numeric-predicate vocabulary for NumberFilter and MoneyFilter.
 * A filter value is a predicate — an operator plus its operand(s). `value2` is
 * used only by the `between` operator (the upper bound); a `null` predicate
 * means "no filter set".
 */
export type NumberOperator = 'gt' | 'lt' | 'between' | 'eq' | 'neq';

export interface NumberPredicate {
    operator: NumberOperator;
    value: number | null;
    value2: number | null;
}

export const NUMBER_OPERATORS: { value: NumberOperator; label: string }[] = [
    { value: 'gt', label: 'Above' },
    { value: 'lt', label: 'Below' },
    { value: 'between', label: 'Between' },
    { value: 'eq', label: 'Equals' },
    { value: 'neq', label: 'Not equals' },
];
