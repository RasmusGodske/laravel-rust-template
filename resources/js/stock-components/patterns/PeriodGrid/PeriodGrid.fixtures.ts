/**
 * PeriodGrid's fixtures: rows of values over time (one person's settings at mixed recurrences, one setting across
 * many people) and unsaved changes to them, as plain data, which the page's artboards and the tests render. Every
 * state pins `today`, so where the grid opens and where today is marked are the same every time.
 */
import type { TimelinePeriod } from '@/stock-components/lib/timeline';
import type { PeriodGridChange } from './periodGridEditing';
import type { PeriodGridRow, PeriodGridRowBadgePlacement } from './periodGridLayout';

type GridValue = number | string;

export interface PeriodGridStoryArgs {
    rows: PeriodGridRow<GridValue>[];
    today: string;
    readonly?: boolean;
    rowHeading?: string;
    /** Where a changed row's changes badge sits. */
    rowBadge?: PeriodGridRowBadgePlacement;
    /** Rendered into the `#subject` slot: a name… */
    subject?: string;
    /** …and a line under it. */
    subjectDetail?: string;
    /** Unsaved changes the grid opens with (`v-model:changes`). */
    changes?: PeriodGridChange<GridValue>[];
    /** Render the review step's change list for `rows` + `changes` instead of the grid. */
    changeList?: boolean;
}

interface PeriodGridStory {
    name: string;
    args: PeriodGridStoryArgs;
}

const TODAY = '2026-10-06';

const p = (first_day: string | null, last_day: string | null, value: GridValue): TimelinePeriod<GridValue> => ({
    first_day,
    last_day,
    value,
});

/** One person's settings, each read at its own recurrence. */
const personRows: PeriodGridRow<GridValue>[] = [
    {
        key: 'monthly_hours_target',
        input: 'number',
        label: 'Monthly hours target',
        recurrence: 'monthly',
        periods: [
            p(null, '2026-04-14', 6000),
            p('2026-04-15', '2026-06-30', 6500),
            p('2026-07-01', '2026-07-31', 8000),
            p('2026-08-01', '2026-08-31', 9500),
            p('2026-09-01', null, 8000),
        ],
    },
    {
        key: 'quarterly_budget',
        input: 'number',
        label: 'Quarterly budget',
        recurrence: 'quarterly',
        periods: [p(null, '2026-06-30', 80000), p('2026-07-01', '2026-09-30', 100000), p('2026-10-01', null, 80000)],
    },
    {
        key: 'discount_rate',
        input: 'number',
        label: 'Discount rate',
        recurrence: 'monthly',
        periods: [p(null, '2026-01-19', 0.05), p('2026-01-20', '2026-03-09', 0.06), p('2026-03-10', null, 0.065)],
    },
    {
        key: 'car_allowance',
        input: 'number',
        label: 'Car allowance',
        recurrence: 'monthly',
        periods: [p(null, '2026-03-31', 2500), p('2026-06-01', null, 3000)],
    },
    {
        key: 'annual_cap',
        input: 'number',
        label: 'Annual cap',
        recurrence: 'yearly',
        periods: [
            p(null, '2023-12-31', 120000),
            p('2024-01-01', '2024-12-31', 140000),
            p('2025-01-01', '2025-03-31', 150000),
            p('2025-04-01', '2025-12-31', 155000),
            p('2026-01-01', null, 160000),
        ],
    },
    {
        key: 'contract_type',
        label: 'Contract type',
        recurrence: 'quarterly',
        periods: [p('2024-03-01', '2025-06-30', 'Hourly'), p('2025-07-01', null, 'Salaried')],
    },
    {
        key: 'employer_number',
        label: 'Employer number',
        recurrence: 'monthly',
        periods: [p(null, '2025-02-11', '4471'), p('2025-02-12', null, '4471-B')],
    },
];

/** Three unsaved changes to the person's settings: a raised month, a new quarter, and a value that ends. */
const personChanges: PeriodGridChange<GridValue>[] = [
    { rowKey: 'monthly_hours_target', first_day: '2026-10-01', last_day: '2026-12-31', value: 9000 },
    { rowKey: 'quarterly_budget', first_day: '2027-01-01', last_day: null, value: 90000 },
    { rowKey: 'car_allowance', first_day: '2027-01-01', last_day: null, value: null },
];

const people = ['Mette Larsen', 'Jonas Holm', 'Sofie Berg', 'Emil Kristensen', 'Freja Nielsen', 'Oliver Madsen', 'Ida Poulsen'];

/** One field — the monthly hours target — across many people. */
const bulkRows: PeriodGridRow<GridValue>[] = people.map((name, i) => {
    const base = 5000 + i * 500;
    const periods =
        i === 3
            ? [p(null, '2026-03-14', base), p('2026-03-15', null, base + 1000)]
            : i % 2
              ? [
                    p(null, '2025-12-31', base),
                    p('2026-01-01', '2026-06-30', base + 500),
                    p('2026-07-01', '2026-07-31', base + 2000),
                    p('2026-08-01', null, base + 500),
                ]
              : [p(null, '2025-12-31', base), p('2026-01-01', null, base + 500)];

    return { key: `person-${i + 1}`, label: name, recurrence: 'monthly', periods };
});

export const periodGridStories: PeriodGridStory[] = [
    // A person with settings at mixed recurrences (monthly, quarterly, yearly).
    {
        name: 'PersonMixedRecurrences',
        args: { rows: personRows, today: TODAY, rowHeading: 'Field', subject: 'Mette Larsen', subjectDetail: 'Sales North' },
    },
    // A value changing mid-month: April holds two values — "2 values" monthly,
    // both shown side by side in the wider quarterly cell.
    {
        name: 'ValueChangesMidMonth',
        args: {
            rows: [
                {
                    key: 'monthly',
                    label: 'Monthly hours target',
                    recurrence: 'monthly',
                    periods: [p(null, '2026-04-14', 6000), p('2026-04-15', null, 6500)],
                },
                {
                    key: 'quarterly',
                    label: 'Read quarterly',
                    recurrence: 'quarterly',
                    periods: [p(null, '2026-04-14', 6000), p('2026-04-15', null, 6500)],
                },
            ],
            today: TODAY,
            rowHeading: 'Field',
        },
    },
    // An empty stretch between two values reads "No value", never a default.
    {
        name: 'EmptyStretch',
        args: {
            rows: [
                {
                    key: 'car_allowance',
                    label: 'Car allowance',
                    recurrence: 'monthly',
                    periods: [p(null, '2026-03-31', 2500), p('2026-06-01', null, 3000)],
                },
            ],
            today: TODAY,
            rowHeading: 'Field',
        },
    },
    // One value with no start and no end: a single bar with arrows at both edges.
    {
        name: 'OpenBothWays',
        args: {
            rows: [{ key: 'employer_number', label: 'Employer number', recurrence: 'monthly', periods: [p(null, null, '4471')] }],
            today: TODAY,
            rowHeading: 'Field',
        },
    },
    // Several years of history; the grid opens on today's year.
    {
        name: 'LongHistory',
        args: {
            rows: [
                {
                    key: 'annual_cap',
                    label: 'Annual cap',
                    recurrence: 'yearly',
                    periods: [
                        p('2019-01-01', '2020-12-31', 90000),
                        p('2021-01-01', '2022-12-31', 105000),
                        p('2023-01-01', '2024-12-31', 120000),
                        p('2025-01-01', null, 160000),
                    ],
                },
                {
                    key: 'quarterly_budget',
                    label: 'Quarterly budget',
                    recurrence: 'quarterly',
                    periods: [p('2019-04-01', '2022-06-30', 60000), p('2022-07-01', null, 80000)],
                },
            ],
            today: TODAY,
            rowHeading: 'Field',
        },
    },
    // One field across many people — the bulk shape.
    {
        name: 'BulkOneFieldManyPeople',
        args: { rows: bulkRows, today: TODAY, rowHeading: 'People', subject: 'Monthly hours target' },
    },
    // Read-only.
    {
        name: 'ReadOnly',
        args: {
            rows: personRows,
            today: TODAY,
            readonly: true,
            rowHeading: 'Field',
            subject: 'Mette Larsen',
            subjectDetail: 'Sales North',
        },
    },
    // Editing: three unsaved changes, outlined and counted; the changes bar shows.
    {
        name: 'EditingWithChanges',
        args: {
            rows: personRows,
            today: TODAY,
            rowHeading: 'Field',
            subject: 'Mette Larsen',
            subjectDetail: 'Sales North',
            changes: personChanges,
        },
    },
    // The value editor, opened on a bar (the story's play presses Enter on it).
    {
        name: 'ValueEditorOpen',
        args: { rows: personRows, today: TODAY, rowHeading: 'Field', subject: 'Mette Larsen', subjectDetail: 'Sales North' },
    },
    // The several-values editor, opened on a bucket holding two values.
    {
        name: 'SeveralValuesEditorOpen',
        args: { rows: personRows, today: TODAY, rowHeading: 'Field', subject: 'Mette Larsen', subjectDetail: 'Sales North' },
    },
    // Stepping through the changes: the first is ringed and its card shows.
    {
        name: 'SteppingThroughChanges',
        args: {
            rows: personRows,
            today: TODAY,
            rowHeading: 'Field',
            subject: 'Mette Larsen',
            subjectDetail: 'Sales North',
            changes: personChanges,
        },
    },
    // Before: the saved values, with the changes still outlined.
    {
        name: 'BeforeChanges',
        args: {
            rows: personRows,
            today: TODAY,
            rowHeading: 'Field',
            subject: 'Mette Larsen',
            subjectDetail: 'Sales North',
            changes: personChanges,
        },
    },
    // The review step's list of the changes, grouped by row.
    {
        name: 'ReviewChangeList',
        args: { rows: personRows, today: TODAY, changes: personChanges, changeList: true },
    },
    // Labels longer than the label column truncate; the changes badge stays whole.
    {
        name: 'LongRowLabels',
        args: {
            rows: [
                { ...bulkRows[0], key: 'long-name', label: 'Cristiano Ronaldo dos Santos Aveiro' },
                {
                    ...bulkRows[1],
                    key: 'long-unbroken',
                    label: 'Quarterly_new_projects_budget_for_the_enterprise_segment',
                },
                bulkRows[2],
            ],
            today: TODAY,
            rowHeading: 'People',
            subject: 'Monthly hours target',
            changes: [{ rowKey: 'long-name', first_day: '2026-10-01', last_day: null, value: 9000 }],
        },
    },
    // The changes badge beside the label, on its line: a long label truncates, the badge stays whole.
    {
        name: 'LongRowLabelsBadgeBeside',
        args: {
            rows: [
                { ...bulkRows[0], key: 'long-name', label: 'Cristiano Ronaldo dos Santos Aveiro' },
                {
                    ...bulkRows[1],
                    key: 'long-unbroken',
                    label: 'Quarterly_new_projects_budget_for_the_enterprise_segment',
                },
                bulkRows[2],
            ],
            today: TODAY,
            rowHeading: 'People',
            rowBadge: 'beside',
            subject: 'Monthly hours target',
            changes: [
                { rowKey: 'long-name', first_day: '2026-10-01', last_day: null, value: 9000 },
                { rowKey: 'long-unbroken', first_day: '2026-11-01', last_day: '2026-11-30', value: 7500 },
                { rowKey: 'long-unbroken', first_day: '2027-01-01', last_day: null, value: 8000 },
                { rowKey: bulkRows[2].key, first_day: '2026-12-01', last_day: '2026-12-31', value: 5000 },
            ],
        },
    },
];
