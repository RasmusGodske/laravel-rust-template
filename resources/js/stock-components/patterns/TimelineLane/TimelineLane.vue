<script setup lang="ts" generic="V">
/**
 * TimelineLane — one entity-less lane of PeriodValues on a self-owned scale.
 *
 * Owns its own scale (`createTimelineScale` + `useElementWidth`), windowing,
 * clipping, adjacency, and per-segment diff classification.
 *
 * Props
 * -----
 * - `before`   : the full (unclipped) period array to render (or "before" state in diff).
 *                Periods speak the stack's public inclusive-day boundary
 *                (`first_day`/`last_day`, see `lib/timeline.ts`); the
 *                half-open drawing-coordinate conversion happens inside
 *                `timelineLane.ts`'s pure functions via the shared helper —
 *                this component passes periods straight through untouched.
 * - `after`    : when provided, enables diff mode — segments are classified as
 *                unchanged/added/removed/truncated/value-changed.
 * - `start`/`end`: the visible time window (viewport, not data) — stays `Date`;
 *                  periods outside are clipped.
 *
 * Slots
 * -----
 * - `#period { segment }` : renders the value inside a PeriodValue cell.
 *   Receives the full ClippedSegment so consumers can read changeKind, original, etc.
 *   Defaults to a bare string representation of the value (via PeriodValue's default slot).
 *
 * - `#tooltip { segment }` : hover content for a period's bar. Omit for no tooltip.
 *
 * A period may carry `tone` (fills the bar by state) and `label` (the bar's
 * accessible name); both are passed straight to PeriodValue. In diff mode
 * `changeKind` colours the bar and takes precedence over `tone`.
 *
 * Emits
 * -----
 * - `period-click { period }` : bubbled up when a PeriodValue is clicked.
 *
 * Width guard
 * -----------
 * measuredWidth starts at 0. When 0, no segments are rendered and period-click
 * is suppressed so neither path feeds 0 into the scale.
 *
 * standalone-capable; owns its own scale.
 * windowing / clipping lives in the lane.
 * diff classification lives in the lane.
 */
import type { PropType } from 'vue';
import { computed, ref } from 'vue';
import type { TimelinePeriod } from '@/stock-components/lib/timeline';
import { createTimelineScale } from '@/stock-components/lib/timelineScale';
import { useElementWidth } from '@/stock-components/lib/useElementWidth';
import { PeriodValue } from '@/stock-components/primitives/PeriodValue';
import { computeLaneSegments, computeDiffRows } from './timelineLane';
import type { ClippedSegment } from './timelineLane';
import {
    timelineLaneRoot,
    timelineLaneRootDiff,
    timelineLaneSubRow,
    timelineLaneSegment,
    timelineLaneContinuesStart,
    timelineLaneContinuesEnd,
} from './timelineLane.styles';
import type { ComponentEnvironment } from '@/stock-components/lib/componentEnvironment';
import { useInjectedTranslate } from '@/stock-components/lib/translations.generated';

/**
 * ClippedSegment is the slot prop type for #period — re-exported so consumers
 * can type the slot scope without reaching into internal modules.
 *
 * @public
 */
export type { ClippedSegment } from './timelineLane';

/**
 * ChangeKind is exposed via the #period slot scope (segment.changeKind).
 * Re-exported for consumer type inference without internal module access.
 *
 * @public
 */
export type { ChangeKind } from '@/stock-components/lib/timeline';

const props = defineProps({
    /** The environment this component is shown in (viewport, input, clock, locale): everything it would otherwise ask the browser. */
    componentEnvironment: {
        type: Object as PropType<ComponentEnvironment>,
        required: true,
    },
    /**
     * The base period array. When `after` is absent this is rendered directly;
     * when `after` is present this is the "before" state for diff classification.
     */
    before: {
        type: Array as PropType<TimelinePeriod<V>[]>,
        required: true,
    },
    /**
     * The "after" period array. When provided enables diff mode: each segment is
     * classified as unchanged/added/removed/truncated/value-changed against `before`.
     */
    after: {
        type: Array as PropType<TimelinePeriod<V>[]>,
        default: undefined,
    },
    /** Left boundary of the visible time window. */
    start: {
        type: Object as PropType<Date>,
        required: true,
    },
    /** Right boundary of the visible time window. */
    end: {
        type: Object as PropType<Date>,
        required: true,
    },
});
const t = useInjectedTranslate();

const emit = defineEmits<{
    'period-click': [{ period: TimelinePeriod<V> }];
}>();

defineSlots<{
    period(props: { segment: ClippedSegment<V> }): unknown;
    /** Hover content for a period; when provided each bar gets a tooltip. */
    tooltip(props: { segment: ClippedSegment<V> }): unknown;
}>();

// The periods the lane holds, as data: they are read whether or not the lane has been measured and drawn. In diff mode
// the periods after the change are the ones read.

// ── Container measurement ────────────────────────────────────────────────────

const containerRef = ref<HTMLElement | null>(null);
const { width: measuredWidth } = useElementWidth(containerRef);

// ── Scale ────────────────────────────────────────────────────────────────────

/**
 * Only build a scale when measuredWidth > 0 to avoid the degenerate case.
 * Matches the same guard used by TimelineAxis.
 */
const scale = computed(() => (measuredWidth.value > 0 ? createTimelineScale(props.start, props.end, measuredWidth.value) : null));

// ── Segments ─────────────────────────────────────────────────────────────────

/** Single-row mode: all segments merged (used when `after` is not provided). */
const segments = computed((): ClippedSegment<V>[] => {
    if (!scale.value || props.after !== undefined) return [];
    return computeLaneSegments(props.before, undefined, scale.value);
});

/** Diff mode: before-row segments (surviving + removed). */
const diffBeforeRow = computed((): ClippedSegment<V>[] => {
    if (!scale.value || props.after === undefined) return [];
    return computeDiffRows(props.before, props.after, scale.value).beforeRow;
});

/** Diff mode: after-row segments (classified by changeKind). */
const diffAfterRow = computed((): ClippedSegment<V>[] => {
    if (!scale.value || props.after === undefined) return [];
    return computeDiffRows(props.before, props.after, scale.value).afterRow;
});

// ── Click handler ─────────────────────────────────────────────────────────────

function handlePeriodClick(segment: ClippedSegment<V>): void {
    if (!scale.value) return; // Width guard — suppress when scale is degenerate.
    emit('period-click', { period: segment.original });
}
</script>

<template>
    <div
        ref="containerRef"
        :class="after === undefined ? timelineLaneRoot : timelineLaneRootDiff"
        role="group"
        :aria-label="after === undefined ? t('stock-timeline-lane-lane') : t('stock-timeline-lane-lane-diff')"
    >
        <!--
        Single stable root: `ref="containerRef"` lives here and never unmounts.
        When `after` toggles (undefined ↔ array), only the inner layout switches —
        the measured element stays in the DOM so the ResizeObserver keeps firing.

        Before this fix both branches of v-if/v-else were root elements, each
        carrying ref="containerRef". Vue only binds a template ref to whichever
        branch is currently rendered. When `after` changed from undefined → array
        (dry-run populates afterEntries), Vue destroyed the single-row root and
        mounted the diff root — but useElementWidth's ResizeObserver was still
        watching the detached element, so measuredWidth fell to 0 → scale null →
        computeDiffRows returned [] → no bars rendered.
    -->
        <!-- Single-row mode (no after prop): one flat row of segments. -->
        <template v-if="after === undefined && measuredWidth > 0">
            <div
                v-for="(segment, idx) in segments"
                :key="idx"
                :class="timelineLaneSegment"
                :style="{ left: `${segment.x}px`, width: `${segment.width}px` }"
                :data-change-kind="segment.changeKind"
                :data-continues-start="segment.continuesStart || undefined"
                :data-continues-end="segment.continuesEnd || undefined"
            >
                <!-- value is intentionally not bound: callers render it via the #period slot. -->
                <PeriodValue
                    :componentEnvironment="componentEnvironment"
                    class="w-full h-full"
                    :tone="segment.original.tone"
                    :aria-label="segment.original.label"
                    @click="handlePeriodClick(segment)"
                >
                    <slot name="period" :segment="segment">
                        {{ String(segment.original.value ?? '') }}
                    </slot>
                    <template v-if="$slots.tooltip" #tooltip>
                        <slot name="tooltip" :segment="segment" />
                    </template>
                </PeriodValue>

                <!-- Continues affordance overlays -->
                <div v-if="segment.continuesStart" :class="timelineLaneContinuesStart" aria-hidden="true" />
                <div v-if="segment.continuesEnd" :class="timelineLaneContinuesEnd" aria-hidden="true" />
            </div>
        </template>

        <!-- Diff mode (after prop present): two stacked sub-rows (Before + After). -->
        <template v-else-if="after !== undefined && measuredWidth > 0">
            <!-- Before sub-row — history with removed periods de-emphasised -->
            <div :class="timelineLaneSubRow" data-row="before">
                <div
                    v-for="(segment, idx) in diffBeforeRow"
                    :key="`before-${idx}`"
                    :class="timelineLaneSegment"
                    :style="{ left: `${segment.x}px`, width: `${segment.width}px` }"
                    :data-change-kind="segment.changeKind"
                    :data-continues-start="segment.continuesStart || undefined"
                    :data-continues-end="segment.continuesEnd || undefined"
                >
                    <PeriodValue
                        :componentEnvironment="componentEnvironment"
                        :changeKind="segment.changeKind"
                        class="w-full h-full"
                        :aria-label="segment.original.label"
                        @click="handlePeriodClick(segment)"
                    >
                        <slot name="period" :segment="segment">
                            {{ String(segment.original.value ?? '') }}
                        </slot>
                        <template v-if="$slots.tooltip" #tooltip>
                            <slot name="tooltip" :segment="segment" />
                        </template>
                    </PeriodValue>
                    <div v-if="segment.continuesStart" :class="timelineLaneContinuesStart" aria-hidden="true" />
                    <div v-if="segment.continuesEnd" :class="timelineLaneContinuesEnd" aria-hidden="true" />
                </div>
            </div>

            <!-- After sub-row — proposed result colored by changeKind -->
            <div :class="timelineLaneSubRow" data-row="after">
                <div
                    v-for="(segment, idx) in diffAfterRow"
                    :key="`after-${idx}`"
                    :class="timelineLaneSegment"
                    :style="{ left: `${segment.x}px`, width: `${segment.width}px` }"
                    :data-change-kind="segment.changeKind"
                    :data-continues-start="segment.continuesStart || undefined"
                    :data-continues-end="segment.continuesEnd || undefined"
                >
                    <PeriodValue
                        :componentEnvironment="componentEnvironment"
                        :changeKind="segment.changeKind"
                        class="w-full h-full"
                        :aria-label="segment.original.label"
                        @click="handlePeriodClick(segment)"
                    >
                        <slot name="period" :segment="segment">
                            {{ String(segment.original.value ?? '') }}
                        </slot>
                        <template v-if="$slots.tooltip" #tooltip>
                            <slot name="tooltip" :segment="segment" />
                        </template>
                    </PeriodValue>
                    <div v-if="segment.continuesStart" :class="timelineLaneContinuesStart" aria-hidden="true" />
                    <div v-if="segment.continuesEnd" :class="timelineLaneContinuesEnd" aria-hidden="true" />
                </div>
            </div>
        </template>
    </div>
</template>
