/**
 * DateTimeFilter's fixtures: its states as plain data (empty, a predicate on moments in `YYYY-MM-DDTHH:mm`, and open), which
 * the page's artboards and the tests render.
 */
import type { DatePredicate } from '@/stock-components/patterns/DateFilter';

export interface DateTimeFilterStoryArgs {
    label: string;
    testid: string;
    placeholder?: string;
    disabled?: boolean;
    contentClass?: string;
    modelValue?: DatePredicate | null;
    /** Whether the panel is open. */
    open?: boolean;
}

interface DateTimeFilterStory {
    name: string;
    args: DateTimeFilterStoryArgs;
}

export const dateTimeFilterStories: DateTimeFilterStory[] = [
    { name: 'Empty', args: { label: 'Updated', testid: 'updated' } },
    { name: 'After', args: { label: 'Updated', testid: 'updated', modelValue: { operator: 'after', value: '2026-03-01T14:30', value2: null } } },
    {
        name: 'Between',
        args: {
            label: 'Updated',
            testid: 'updated',
            modelValue: { operator: 'between', value: '2026-03-01T09:00', value2: '2026-03-01T17:00' },
        },
    },
    {
        name: 'Open',
        args: {
            label: 'Updated',
            testid: 'updated',
            modelValue: { operator: 'after', value: '2026-03-01T14:30', value2: null },
            open: true,
        },
    },
];
