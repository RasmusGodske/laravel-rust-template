/**
 * TimelineTable's fixtures: three people and their periods in one year (current only, before and after a change,
 * read-only with states) and drawn selections, as plain data, which the page's artboards and the tests render. The
 * dates are fixed, so every render is the same.
 */

import type { TimelineTablePeriodEntry, SelectionRange } from './TimelineTable.vue';
import { drawingRangeToInclusiveDays } from '@/stock-components/lib/timelineDays';

// ── Entity type used in stories ───────────────────────────────────────────────

export interface Employee {
    id: number;
    name: string;
    department: string;
}

// ── Story args type ───────────────────────────────────────────────────────────

export interface TimelineTableStoryArgs {
    entities: Employee[];
    periods: TimelineTablePeriodEntry<string>[];
    start: Date;
    end: Date;
    selection: SelectionRange[];
    /**
     * Per-range label text keyed by SelectionRange id.
     * Used by the `#selectionLabel` / `renderSelectionLabel` slot in the
     * WithSelection story.
     */
    selectionLabels: Record<string, string>;
    /** Display-only mode: no drag-to-create, edge handles or delete. */
    readonly?: boolean;
    /** Inclusive day (`YYYY-MM-DD`) marked with the today line. */
    today?: string;
}

interface TimelineTableStory {
    name: string;
    args: TimelineTableStoryArgs;
}

// ── Fixed dates for deterministic snapshots ───────────────────────────────────
//
// These stay as half-open drawing-coordinate Dates (the shape the fixtures
// were authored against); `period()`/`selection()` below convert each
// {from, to} pair to the stack's public inclusive first_day/last_day via the
// shared stack helper, so a fixture's VISIBLE bar is unchanged by the
// boundary migration.

const JAN_2024 = new Date('2024-01-01');
const APR_2024 = new Date('2024-04-01');
const JUL_2024 = new Date('2024-07-01');
const OCT_2024 = new Date('2024-10-01');
const DEC_2024 = new Date('2024-12-31');

/** Build a TimelinePeriod from a half-open {from, to} drawing pair + value. */
function period(from: Date | null, to: Date | null, value: string): TimelineTablePeriodEntry<string>['before'][number] {
    const { first_day, last_day } = drawingRangeToInclusiveDays(from, to);
    return { first_day, last_day, value };
}

/** Build a SelectionRange from a half-open {from, to} drawing pair + id. */
function selectionRange(id: string, from: Date, to: Date): SelectionRange {
    const { first_day, last_day } = drawingRangeToInclusiveDays(from, to);
    return { id, first_day: first_day!, last_day: last_day! };
}

// ── Sample entities ───────────────────────────────────────────────────────────

export const sampleEntities: Employee[] = [
    { id: 1, name: 'Alice', department: 'Engineering' },
    { id: 2, name: 'Bob', department: 'Sales' },
    { id: 3, name: 'Carol', department: 'Marketing' },
];

// ── Sample periods (before-only — current state) ──────────────────────────────

export const currentOnlyPeriods: TimelineTablePeriodEntry<string>[] = [
    {
        entityKey: 1,
        before: [period(JAN_2024, JUL_2024, '5%'), period(JUL_2024, DEC_2024, '8%')],
    },
    {
        entityKey: 2,
        before: [period(JAN_2024, APR_2024, '6%'), period(APR_2024, OCT_2024, '9%'), period(OCT_2024, DEC_2024, '12%')],
    },
    {
        entityKey: 3,
        before: [period(null, null, '7%')],
    },
];

// ── Sample periods (before + after diff) ──────────────────────────────────────

const diffPeriods: TimelineTablePeriodEntry<string>[] = [
    {
        entityKey: 1,
        before: [period(JAN_2024, JUL_2024, '5%'), period(JUL_2024, DEC_2024, '8%')],
        after: [period(JAN_2024, JUL_2024, '5%'), period(JUL_2024, DEC_2024, '10%')],
    },
    {
        entityKey: 2,
        before: [period(JAN_2024, OCT_2024, '6%'), period(OCT_2024, DEC_2024, '12%')],
        after: [period(JAN_2024, APR_2024, '6%'), period(APR_2024, DEC_2024, '9%')],
    },
    {
        entityKey: 3,
        before: [period(null, null, '7%')],
        after: [period(null, JUL_2024, '7%'), period(JUL_2024, null, '11%')],
    },
];

// ── Sample periods (read-only, toned) ─────────────────────────────────────────

/** Toned + labelled periods: one past, one current, one scheduled, one being edited. */
const tonedPeriods: TimelineTablePeriodEntry<string>[] = [
    {
        entityKey: 1,
        before: [
            { first_day: '2024-01-01', last_day: '2024-04-30', value: 'Support', tone: 'past', label: 'Support, 1 Jan 2024 to 30 Apr 2024' },
            { first_day: '2024-05-01', last_day: null, value: 'Sales', tone: 'current', label: 'Sales, from 1 May 2024' },
        ],
    },
    {
        entityKey: 2,
        before: [
            { first_day: '2024-02-01', last_day: '2024-06-30', value: 'Sales', tone: 'past', label: 'Sales, 1 Feb 2024 to 30 Jun 2024' },
            { first_day: '2024-09-01', last_day: '2024-12-31', value: 'Support', tone: 'scheduled', label: 'Support, 1 Sep 2024 to 31 Dec 2024' },
        ],
    },
    {
        entityKey: 3,
        before: [{ first_day: '2024-03-01', last_day: '2024-08-31', value: 'Sales', tone: 'editing', label: 'Sales, 1 Mar 2024 to 31 Aug 2024' }],
    },
];

// ── Sample selection ──────────────────────────────────────────────────────────

export const sampleSelection: SelectionRange[] = [
    selectionRange('story-sel-1', APR_2024, JUL_2024),
    selectionRange('story-sel-2', OCT_2024, DEC_2024),
];

/** Label text for each range in sampleSelection — used by the selectionLabel slot. */
const sampleSelectionLabels: Record<string, string> = {
    'story-sel-1': '10%',
    'story-sel-2': '12%',
};

/**
 * TimelineTable stories covering the key visual states:
 * 1. N entities aligned under one axis — current state only.
 * 2. Before/after diff per entity — change classification visualized.
 * 3. Active selection overlay — committed selection ranges with labels shown.
 * 4. Entity with no periods entry — renders an empty lane.
 * 5. Read-only, toned periods with a today marker.
 */
export const timelineTableStories: TimelineTableStory[] = [
    // ── Story 1: Multiple entities, current state ──────────────────────────
    {
        name: 'MultipleEntities',
        args: {
            entities: sampleEntities,
            periods: currentOnlyPeriods,
            start: JAN_2024,
            end: DEC_2024,
            selection: [],
            selectionLabels: {},
        },
    },

    // ── Story 2: Before/after diff ─────────────────────────────────────────
    {
        name: 'DiffView',
        args: {
            entities: sampleEntities,
            periods: diffPeriods,
            start: JAN_2024,
            end: DEC_2024,
            selection: [],
            selectionLabels: {},
        },
    },

    // ── Story 3: With active selection overlays + labels ───────────────────
    {
        name: 'WithSelection',
        args: {
            entities: sampleEntities,
            periods: currentOnlyPeriods,
            start: JAN_2024,
            end: DEC_2024,
            selection: sampleSelection,
            selectionLabels: sampleSelectionLabels,
        },
    },

    // ── Story 4: Entity with no periods (empty lane) ───────────────────────
    {
        name: 'EmptyLane',
        args: {
            entities: sampleEntities,
            // Only entity 1 has periods; 2 and 3 get empty lanes.
            periods: [
                {
                    entityKey: 1,
                    before: [period(JAN_2024, DEC_2024, '5%')],
                },
            ],
            start: JAN_2024,
            end: DEC_2024,
            selection: [],
            selectionLabels: {},
        },
    },

    // ── Story 5: Read-only, toned periods with a today marker ──────────────
    {
        name: 'ReadOnlyWithToday',
        args: {
            entities: sampleEntities,
            periods: tonedPeriods,
            start: JAN_2024,
            end: DEC_2024,
            selection: [],
            selectionLabels: {},
            readonly: true,
            today: '2024-07-15',
        },
    },
];

// The window's edges, for stories that build their own args.
export { JAN_2024, DEC_2024 };
