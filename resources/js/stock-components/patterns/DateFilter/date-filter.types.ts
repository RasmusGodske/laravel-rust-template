/**
 * Shared date-predicate vocabulary for DateFilter and DateTimeFilter.
 * `value`/`value2` are ISO strings — `YYYY-MM-DD` for DateFilter,
 * `YYYY-MM-DDTHH:mm` for DateTimeFilter. `value2` is used only by `between`.
 * A `null` predicate means "no filter set".
 */
export type DateOperator = 'before' | 'after' | 'between' | 'on' | 'noton';

export interface DatePredicate {
    operator: DateOperator;
    value: string | null;
    value2: string | null;
}

export const DATE_OPERATORS: { value: DateOperator; label: string }[] = [
    { value: 'before', label: 'Before' },
    { value: 'after', label: 'After' },
    { value: 'between', label: 'Between' },
    { value: 'on', label: 'On' },
    { value: 'noton', label: 'Not on' },
];
