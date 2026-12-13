/**
 * TimelineLane's fixtures: lanes of periods in a fixed window (adjacent, with gaps, open-ended) and before/after pairs
 * for its diff, as plain data, which the page's artboards and the tests render. The dates are fixed, so every render
 * is the same.
 */

import type { TimelinePeriod } from '@/stock-components/lib/timeline';
import { drawingRangeToInclusiveDays } from '@/stock-components/lib/timelineDays';

// ── Shared story args type ────────────────────────────────────────────────────

export interface TimelineLaneStoryArgs {
    before: TimelinePeriod<string>[];
    after?: TimelinePeriod<string>[];
    start: Date;
    end: Date;
}

interface TimelineLaneStory {
    name: string;
    args: TimelineLaneStoryArgs;
}

// ── Fixed dates for deterministic snapshots ───────────────────────────────────
//
// These stay as half-open drawing-coordinate Dates (the shape the fixtures
// were authored against); `period()` below converts each {from, to} pair to
// the stack's public inclusive first_day/last_day via the shared stack
// helper, so a fixture's VISIBLE bar is unchanged by the boundary migration.

const JAN_2024 = new Date('2024-01-01');
const APR_2024 = new Date('2024-04-01');
const JUL_2024 = new Date('2024-07-01');
const OCT_2024 = new Date('2024-10-01');
const DEC_2024 = new Date('2024-12-31');
const JAN_2025 = new Date('2025-01-01');
const MAR_2024 = new Date('2024-03-31');
const SEP_2024 = new Date('2024-09-30');

/** Build a TimelinePeriod from a half-open {from, to} drawing pair + value. */
function period(from: Date | null, to: Date | null, value: string): TimelinePeriod<string> {
    const { first_day, last_day } = drawingRangeToInclusiveDays(from, to);
    return { first_day, last_day, value };
}

/**
 * TimelineLane stories covering the key visual states:
 * 1. Contiguous — adjacent periods, each still its own rounded bar (a 2px inset
 *    separates them; the lane does NOT square shared edges).
 * 2. Gap — non-adjacent periods with a visible gap between them.
 * 3. Open-ended / edge-clipped — continues affordance visible.
 * 4. Unchanged diff — before === after, all after-segments unchanged.
 * 5. Mixed diff — the after row's colour axis: unchanged/value-changed/truncated/added.
 * 6. Two-row diff — the structural axis: removal (before bar with no after bar
 *    beneath it) and addition (after bar with no before bar above it).
 *
 * What the diff stories CAN show is bounded by the component, so the data below is
 * built against `classifyChangeKind`, not against intent:
 *   · The BEFORE row is always neutral — `computeDiffRows` classifies every before
 *     period `unchanged` on purpose. A removal reads as ABSENCE in the after row.
 *   · The AFTER row can be unchanged / value-changed / truncated / added.
 *     `classifyChangeKind` never returns 'removed', so no lane story can render a
 *     'removed' fill; only PeriodValue's own ChangeKindRemoved story shows it.
 *   · 'value-changed' requires boundaries to match EXACTLY and the value to differ;
 *     any boundary difference classifies 'truncated' instead. 'added' requires zero
 *     overlap with EVERY before period — one overlapping before period silently
 *     downgrades it to 'truncated'.
 */
export const timelineLaneStories: TimelineLaneStory[] = [
    // ── Story 1: Contiguous periods (square inner edges) ──────────────────────
    {
        name: 'Contiguous',
        args: {
            start: JAN_2024,
            end: DEC_2024,
            before: [
                period(JAN_2024, APR_2024, '5%'),
                period(APR_2024, JUL_2024, '8%'),
                period(JUL_2024, OCT_2024, '10%'),
                period(OCT_2024, DEC_2024, '12%'),
            ],
        },
    },

    // ── Story 2: Gaps between periods (all edges rounded) ─────────────────────
    {
        name: 'WithGaps',
        args: {
            start: JAN_2024,
            end: DEC_2024,
            before: [period(JAN_2024, MAR_2024, '5%'), period(JUL_2024, SEP_2024, '8%')],
        },
    },

    // ── Story 3: Open-ended period extending beyond the window ────────────────
    {
        name: 'OpenEnded',
        args: {
            start: JAN_2024,
            end: DEC_2024,
            before: [period(null, APR_2024, '5%'), period(APR_2024, null, '8%')],
        },
    },

    // ── Story 4: Diff with no changes (before === after → all unchanged) ──────
    {
        name: 'DiffUnchanged',
        args: {
            start: JAN_2024,
            end: DEC_2024,
            before: [period(JAN_2024, JUL_2024, '5%'), period(JUL_2024, DEC_2024, '8%')],
            after: [period(JAN_2024, JUL_2024, '5%'), period(JUL_2024, DEC_2024, '8%')],
        },
    },

    // ── Story 5: Diff exercising every colour the after row can produce ───────
    // Each after segment below is traced through `classifyChangeKind` so the four
    // reachable kinds render as four DISTINCT fills. The previous data produced
    // 'truncated' twice and never reached added/value-changed: both after segments
    // overlapped before's JUL→DEC period with differing boundaries, so the story
    // rendered two identical blue bars while its comments claimed otherwise.
    {
        name: 'DiffMixed',
        args: {
            start: JAN_2024,
            end: JAN_2025,
            before: [
                period(JAN_2024, APR_2024, '5%'),
                period(APR_2024, JUL_2024, '8%'),
                // Ends SEP (not DEC) so the OCT→JAN after period below overlaps
                // nothing and can classify 'added' rather than 'truncated'.
                period(JUL_2024, SEP_2024, '10%'),
            ],
            after: [
                // unchanged (neutral) — identical boundaries and value.
                period(JAN_2024, APR_2024, '5%'),
                // value-changed (amber) — boundaries match exactly, value differs.
                period(APR_2024, JUL_2024, '12%'),
                // truncated (blue) — overlaps before's JUL→SEP, boundaries differ.
                period(JUL_2024, OCT_2024, '10%'),
                // added (green) — overlaps no before period at all.
                period(OCT_2024, JAN_2025, '15%'),
            ],
        },
    },

    // ── Story 6: The structural axis — removal and addition ──────────────────
    // The two-row split's own subject, which the colour axis cannot show: a period
    // dropped between before and after, and one introduced.
    {
        name: 'DiffTwoRows',
        args: {
            start: JAN_2024,
            end: JAN_2025,
            before: [
                period(JAN_2024, APR_2024, '5%'),
                // Removed: nothing in after overlaps it, so the after row shows a
                // gap beneath this bar. Removal is conveyed by absence — the before
                // row itself stays neutral.
                period(APR_2024, JUL_2024, '8%'),
            ],
            after: [
                // unchanged (neutral) — carried over untouched.
                period(JAN_2024, APR_2024, '5%'),
                // added (green) — no before period overlaps it, so the before row
                // shows a gap above this bar.
                period(OCT_2024, JAN_2025, '12%'),
            ],
        },
    },
];
