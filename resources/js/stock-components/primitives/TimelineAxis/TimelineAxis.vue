<script setup lang="ts">
/**
 * TimelineAxis — the ruler/header row of the timeline component family.
 *
 * Renders labeled tick marks for a [start, end] time range, positioned
 * proportionally via a self-built scale. Standalone-capable: measures its own
 * container width with a ResizeObserver (useElementWidth) and builds the scale
 * itself from `createTimelineScale`.
 *
 * Props
 * -----
 * - `start` / `end`: the visible time window.
 * - `tickInterval` (optional): forces a specific granularity ('month' | 'quarter'
 *   | 'year'). When omitted the interval is chosen automatically from the range
 *   duration (< 6 months → month; 6 months – 2 years → quarter; > 2 years → year).
 * - `yearWidth` (optional): switches to calendar mode — the axis draws the whole
 *   years `start`..`end` touch at this many pixels each, years over months, on
 *   the month-uniform calendar scale (`lib/timelineCalendarScale.ts`). It no
 *   longer measures itself: its width is years × yearWidth and the parent
 *   scrolls it. A parent laying out content against the same scale lines up
 *   with the axis by construction. `tickInterval` is ignored in this mode.
 * - `today` (optional): an inclusive day (`YYYY-MM-DD`) marked with a dot on
 *   the axis when inside the window; in calendar mode it also highlights its
 *   year and month.
 *
 * Without `yearWidth` and `today` the axis renders exactly as before.
 *
 * Emits
 * -----
 * - `axis-click { date }`: fired when the user clicks anywhere on the axis.
 *   The click x-offset is converted to a Date via `scale.date(px)`.
 *   NOT emitted when measuredWidth === 0 (scale is degenerate; avoids NaN dates).
 *
 * Width guard
 * -----------
 * measuredWidth starts at 0 (before the first ResizeObserver callback fires).
 * When 0, tick rendering is skipped and axis-click is suppressed so neither
 * path feeds 0 into `createTimelineScale` (which would produce NaN).
 *
 * standalone-capable; owns its own scale (no injected scale). In
 * calendar mode it still builds its own scale, from `start`/`end`/`yearWidth`.
 */
import type { PropType } from 'vue';
import { computed, ref } from 'vue';
import { dayToUtcDate } from '@/stock-components/lib/timelineDays';
import { createTimelineScale } from '@/stock-components/lib/timelineScale';
import { useElementWidth } from '@/stock-components/lib/useElementWidth';
import { cn } from '@/stock-components/lib/cn';
import {
    timelineAxisCalendarMonth,
    timelineAxisCalendarMonthCurrent,
    timelineAxisCalendarRoot,
    timelineAxisCalendarToday,
    timelineAxisCalendarYear,
    timelineAxisCalendarYearBoundary,
    timelineAxisCalendarYearCurrent,
    timelineAxisRoot,
    timelineAxisTick,
    timelineAxisTickLabel,
    timelineAxisTickLine,
    timelineAxisToday,
} from './timelineAxis.styles';
import { computeCalendarAxis } from './timelineAxisCalendar';
import { computeAxisTicks, type TickInterval } from './timelineAxisTicks';

const props = defineProps({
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
    /**
     * Optional granularity hint. When omitted the interval is auto-selected
     * based on the range duration.
     */
    tickInterval: {
        type: String as PropType<TickInterval>,
        default: undefined,
    },
    /**
     * Pixels per year. When set the axis switches to calendar mode: years over
     * months at a fixed width that the parent scrolls.
     */
    yearWidth: {
        type: Number,
        default: undefined,
    },
    /** An inclusive day (`YYYY-MM-DD`) to mark on the axis. */
    today: {
        type: String,
        default: undefined,
    },
});

const emit = defineEmits<{
    'axis-click': [{ date: Date }];
}>();

// ── Container measurement ────────────────────────────────────────────────────

const containerRef = ref<HTMLElement | null>(null);
const { width: measuredWidth } = useElementWidth(containerRef);

// ── Scale + ticks ────────────────────────────────────────────────────────────

/** Calendar mode's layout; null in the default (ticks) mode. */
const calendar = computed(() => (props.yearWidth === undefined ? null : computeCalendarAxis(props.start, props.end, props.yearWidth, props.today)));

/**
 * In the default mode the scale is only built when measuredWidth > 0 (avoids
 * the degenerate case that would make x() and date() return constant 0 /
 * start respectively). Calendar mode has a fixed width, so no guard.
 */
const scale = computed(() => {
    if (calendar.value) {
        return calendar.value.scale;
    }

    return measuredWidth.value > 0 ? createTimelineScale(props.start, props.end, measuredWidth.value) : null;
});

const ticks = computed(() => computeAxisTicks(props.start, props.end, measuredWidth.value, props.tickInterval));

/** The default mode's today dot: pixel x inside the measured window, else null. */
const tickTodayX = computed<number | null>(() => {
    if (!props.today || props.yearWidth !== undefined || !scale.value) return null;
    const x = scale.value.x(dayToUtcDate(props.today));
    return x >= 0 && x <= scale.value.width ? x : null;
});

// ── Click handler ────────────────────────────────────────────────────────────

function handleClick(event: MouseEvent): void {
    if (!scale.value) return; // Width guard — suppress click when scale is degenerate.
    const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
    const px = event.clientX - rect.left;
    emit('axis-click', { date: scale.value.date(px) });
}
</script>

<template>
    <!-- Calendar mode: fixed width per year, years over months. -->
    <div
        v-if="calendar"
        ref="containerRef"
        :class="timelineAxisCalendarRoot"
        :style="{ width: `${calendar.width}px` }"
        role="presentation"
        @click="handleClick"
    >
        <div
            v-for="year in calendar.years"
            :key="year.year"
            :class="cn(timelineAxisCalendarYear, year.x > 0 && timelineAxisCalendarYearBoundary, year.current && timelineAxisCalendarYearCurrent)"
            :style="{ left: `${year.x}px`, width: `${year.width}px` }"
        >
            {{ year.year }}
        </div>
        <div
            v-for="month in calendar.months"
            :key="month.key"
            :class="cn(timelineAxisCalendarMonth, month.current && timelineAxisCalendarMonthCurrent)"
            :style="{ left: `${month.x}px`, width: `${month.width}px` }"
        >
            {{ month.label }}
        </div>
        <div v-if="calendar.todayX !== null" :class="timelineAxisCalendarToday" :style="{ left: `${calendar.todayX}px` }" aria-hidden="true" />
    </div>

    <div v-else ref="containerRef" :class="timelineAxisRoot" role="presentation" @click="handleClick">
        <template v-if="measuredWidth > 0">
            <div v-for="tick in ticks" :key="tick.date.toISOString()" :class="timelineAxisTick" :style="{ left: `${tick.x}px` }">
                <span :class="timelineAxisTickLabel">{{ tick.label }}</span>
                <div :class="timelineAxisTickLine" aria-hidden="true" />
            </div>
            <div v-if="tickTodayX !== null" :class="timelineAxisToday" :style="{ left: `${tickTodayX}px` }" aria-hidden="true" />
        </template>
    </div>
</template>
