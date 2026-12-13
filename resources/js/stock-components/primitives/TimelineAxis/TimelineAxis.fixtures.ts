/**
 * TimelineAxis's fixtures: the windows it rules, as plain data, which the page's artboards and the tests render. Each
 * is a time window with, where a state needs it, a tick interval, a width per year (calendar mode) or a marked day.
 */

import type { TickInterval } from './timelineAxisTicks';

export interface TimelineAxisStoryArgs {
    /** Left boundary of the visible window. */
    start: Date;
    /** Right boundary of the visible window. */
    end: Date;
    /** Optional granularity hint — omit to use auto-selection. */
    tickInterval?: TickInterval;
    /** Pixels per year — switches to calendar mode (years over months). */
    yearWidth?: number;
    /** An inclusive day (`YYYY-MM-DD`) marked on the axis. */
    today?: string;
}

interface TimelineAxisStory {
    name: string;
    args: TimelineAxisStoryArgs;
}

// ── Fixed dates, so every render is the same ─────────────────────────────────

const JAN_2024 = new Date('2024-01-01');
const DEC_2024 = new Date('2024-12-31');
const JAN_2022 = new Date('2022-01-01');
const DEC_2025 = new Date('2025-12-31');
const JAN_2024_MID = new Date('2024-01-01');
const MAR_2024 = new Date('2024-03-31');

/**
 * TimelineAxis stories covering the three granularities:
 * 1. One-year range — auto-selects month ticks.
 * 2. Multi-year range — auto-selects year ticks.
 * 3. Sub-quarter range — auto-selects month ticks.
 * 4. Explicit quarter granularity.
 * 5. Today marked on the default (ticks) axis.
 * 6. Calendar mode — a fixed width per year, years over months, today's year
 *    and month highlighted (the axis PeriodGrid scrolls).
 */
export const timelineAxisStories: TimelineAxisStory[] = [
    {
        name: 'OneYear',
        args: { start: JAN_2024, end: DEC_2024 },
    },
    {
        name: 'MultiYear',
        args: { start: JAN_2022, end: DEC_2025 },
    },
    {
        name: 'SubQuarter',
        args: { start: JAN_2024_MID, end: MAR_2024 },
    },
    {
        name: 'ExplicitQuarters',
        args: { start: JAN_2024, end: DEC_2024, tickInterval: 'quarter' },
    },
    {
        name: 'Today',
        args: { start: JAN_2024, end: DEC_2024, today: '2024-06-15' },
    },
    {
        name: 'Calendar',
        args: {
            start: new Date('2025-01-01T00:00:00Z'),
            end: new Date('2027-01-01T00:00:00Z'),
            yearWidth: 360,
            today: '2026-10-13',
        },
    },
];
