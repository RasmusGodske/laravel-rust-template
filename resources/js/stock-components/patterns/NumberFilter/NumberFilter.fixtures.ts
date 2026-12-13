/**
 * NumberFilter's fixtures: its states (empty, above, between, decimal, open) as plain data, which the page's artboards
 * and the tests render. `open` opens the popover.
 */
import type { NumberPredicate } from './number-filter.types';

export interface NumberFilterStoryArgs {
    label: string;
    testid: string;
    precision?: number;
    placeholder?: string;
    disabled?: boolean;
    contentClass?: string;
    modelValue?: NumberPredicate | null;
    /** When true the popover is open. */
    open?: boolean;
}

interface NumberFilterStory {
    name: string;
    args: NumberFilterStoryArgs;
}

export const numberFilterStories: NumberFilterStory[] = [
    { name: 'Empty', args: { label: 'Tasks', testid: 'tasks' } },
    { name: 'Above', args: { label: 'Tasks', testid: 'tasks', modelValue: { operator: 'gt', value: 5, value2: null } } },
    { name: 'Between', args: { label: 'Tasks', testid: 'tasks', modelValue: { operator: 'between', value: 2, value2: 20 } } },
    { name: 'Decimal', args: { label: 'Rate', testid: 'rate', precision: 2, modelValue: { operator: 'lt', value: 0.15, value2: null } } },
    {
        name: 'Open',
        args: { label: 'Tasks', testid: 'tasks', modelValue: { operator: 'gt', value: 5, value2: null }, open: true },
    },
];
