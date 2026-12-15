/**
 * Test harness for the TimelineLane pattern (page-object analogue).
 *
 * Strategy: under happy-dom, ResizeObserver returns 0 for all geometry, so the
 * component's measuredWidth stays at 0 and no segments render in the DOM. We
 * therefore test the component in two ways:
 *
 * 1. Pure-function surface (`computeLaneSegments`, `classifyChangeKind`) —
 *    injected width + explicit period arrays → asserts segment count, adjacency,
 *    changeKind, and continues flags. No DOM needed.
 *
 * 2. Component surface (`renderTimelineLane`) — verifies the width-guard
 *    behaviour (no segments when measuredWidth === 0, period-click suppressed)
 *    and the slot contract. Slot content IS rendered even at zero width because
 *    segments are only suppressed by `v-if="measuredWidth > 0"`.
 */

import { render, fireEvent, within } from '@testing-library/vue';
import type { RenderResult } from '@testing-library/vue';
import { defineComponent, h, nextTick } from 'vue';
import type { Component } from 'vue';
import TimelineLane from './TimelineLane.vue';
import type { TimelinePeriod } from '@/stock-components/lib/timeline';
import { createTimelineScale } from '@/stock-components/lib/timelineScale';
import { computeLaneSegments, computeDiffRows, classifyChangeKind } from './timelineLane';

// ── Re-export pure helpers for test access ────────────────────────────────────

export { computeLaneSegments, computeDiffRows, classifyChangeKind };

// ── Component harness ─────────────────────────────────────────────────────────

interface TimelineLaneProps {
    before: TimelinePeriod<string>[];
    after?: TimelinePeriod<string>[];
    start: Date;
    end: Date;
    onPeriodClick?: (payload: { period: TimelinePeriod<string> }) => void;
}

interface TimelineLaneHarness {
    /** The root DOM element for this render. */
    container(): HTMLElement;
    /** All segment wrapper divs currently in the DOM. */
    segments(): HTMLElement[];
    /** data-change-kind attribute values for all segments. */
    changeKinds(): string[];
    /** Segments that have data-continues-start set. */
    segmentsWithContinuesStart(): HTMLElement[];
    /** Segments that have data-continues-end set. */
    segmentsWithContinuesEnd(): HTMLElement[];
    /** Fire a click on the nth segment's button (0-indexed). */
    clickSegment(index: number): Promise<void>;
    /** Captured 'period-click' event payloads. */
    emittedPeriodClicks(): Array<{ period: TimelinePeriod<string> }>;
    /**
     * Whether the lane is in diff (two-row) mode — true when the component
     * renders `data-row="before"` and `data-row="after"` sub-row containers.
     */
    isDiffMode(): boolean;
    /** The "before" sub-row container (diff mode only). */
    beforeRow(): HTMLElement | null;
    /** The "after" sub-row container (diff mode only). */
    afterRow(): HTMLElement | null;
}

function timelineLaneApi(utils: RenderResult, emitted: Array<{ period: TimelinePeriod<string> }>): TimelineLaneHarness {
    const root = () => utils.container as HTMLElement;

    return {
        container: root,

        segments(): HTMLElement[] {
            // Segments are divs with data-change-kind attribute.
            return Array.from(
                within(root()).queryAllByRole('group').length > 0 ? root().querySelectorAll('[data-change-kind]') : [],
            ) as HTMLElement[];
        },

        changeKinds(): string[] {
            return (this.segments() as HTMLElement[]).map(el => el.getAttribute('data-change-kind') ?? '');
        },

        segmentsWithContinuesStart(): HTMLElement[] {
            return Array.from(root().querySelectorAll('[data-continues-start]')) as HTMLElement[];
        },

        segmentsWithContinuesEnd(): HTMLElement[] {
            return Array.from(root().querySelectorAll('[data-continues-end]')) as HTMLElement[];
        },

        async clickSegment(index: number): Promise<void> {
            const segs = this.segments();
            const seg = segs[index];
            if (!seg) throw new Error(`Segment at index ${index} not found`);
            const btn = seg.querySelector('button[type="button"]');
            if (!btn) throw new Error(`No button found in segment ${index}`);
            await fireEvent.click(btn);
            await nextTick();
        },

        emittedPeriodClicks(): Array<{ period: TimelinePeriod<string> }> {
            return emitted;
        },

        /**
         * Whether the lane is in diff (two-row) mode — true when the root
         * container carries the "Timeline lane diff" aria-label.
         * Sub-rows (data-row) are inside the measuredWidth guard so they do
         * not appear in happy-dom (zero geometry); use this aria-label check
         * instead.
         */
        isDiffMode(): boolean {
            // The diff-mode root uses aria-label="Timeline lane diff"; the
            // single-row root uses aria-label="Timeline lane".
            const root = utils.container as HTMLElement;
            const laneRoot = root.querySelector('[role="group"]');
            return laneRoot?.getAttribute('aria-label') === 'Timeline lane diff';
        },

        /** The "before" sub-row container (diff mode, measuredWidth > 0 only). */
        beforeRow(): HTMLElement | null {
            return root().querySelector('[data-row="before"]') as HTMLElement | null;
        },

        /** The "after" sub-row container (diff mode, measuredWidth > 0 only). */
        afterRow(): HTMLElement | null {
            return root().querySelector('[data-row="after"]') as HTMLElement | null;
        },
    };
}

/**
 * Render TimelineLane with given props.
 * Under happy-dom, measuredWidth === 0 so segments are suppressed (width guard).
 * The test verifies the guard behaviour; pure-fn tests cover the segment logic.
 */
export function renderTimelineLane(props: TimelineLaneProps): TimelineLaneHarness {
    const emitted: Array<{ period: TimelinePeriod<string> }> = [];

    const wrapperProps: Record<string, unknown> = {
        before: props.before,
        start: props.start,
        end: props.end,
        'onPeriod-click': (payload: { period: TimelinePeriod<string> }) => {
            emitted.push(payload);
        },
    };
    if (props.after !== undefined) {
        wrapperProps['after'] = props.after;
    }
    if (props.onPeriodClick) {
        wrapperProps['onPeriod-click'] = (payload: { period: TimelinePeriod<string> }) => {
            emitted.push(payload);
            props.onPeriodClick!(payload);
        };
    }

    const Wrapper = defineComponent({
        setup() {
            return () => h(TimelineLane as Component, wrapperProps);
        },
    });

    const utils = render(Wrapper);
    return timelineLaneApi(utils, emitted);
}

// ── Pure-function helpers ─────────────────────────────────────────────────────

/**
 * Build a scale with a known width for pure-function tests.
 * Width of 1000px gives clean percentage-based calculations.
 */
export function makeScale(start: Date, end: Date, width = 1000) {
    return createTimelineScale(start, end, width);
}
