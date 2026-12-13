/**
 * DateFilter's fixtures: its states as plain data (empty, a predicate on days in `YYYY-MM-DD`, and open), which the
 * page's artboards and the tests render.
 */
import type { DatePredicate } from './date-filter.types';

export interface DateFilterStoryArgs {
    label: string;
    testid: string;
    placeholder?: string;
    disabled?: boolean;
    contentClass?: string;
    modelValue?: DatePredicate | null;
    /** Whether the panel is open. */
    open?: boolean;
}

interface DateFilterStory {
    name: string;
    args: DateFilterStoryArgs;
}

export const dateFilterStories: DateFilterStory[] = [
    { name: 'Empty', args: { label: 'Period', testid: 'period' } },
    { name: 'After', args: { label: 'Period', testid: 'period', modelValue: { operator: 'after', value: '2026-03-01', value2: null } } },
    { name: 'Between', args: { label: 'Period', testid: 'period', modelValue: { operator: 'between', value: '2026-03-01', value2: '2026-03-31' } } },
    {
        name: 'Open',
        args: {
            label: 'Period',
            testid: 'period',
            modelValue: { operator: 'after', value: '2026-03-01', value2: null },
            open: true,
        },
    },
];
