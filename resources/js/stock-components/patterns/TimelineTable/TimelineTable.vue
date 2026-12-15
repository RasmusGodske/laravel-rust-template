<script setup lang="ts" generic="TEntity, V">
/**
 * @deprecated use PeriodGrid (`@/stock-components/patterns/PeriodGrid`), which
 * reads values per month, quarter or year and edits them. The team periods
 * timeline (no recurrence) and the custom-field bulk editor still use this until
 * they move; see resources/design-system/migrations/timelinetable-to-periodgrid.md.
 *
 * TimelineTable — entity column + aligned TimelineLanes + TimelineAxis on a
 * shared window, with 1D range selection and before/after diff orchestration.
 *
 * Props
 * -----
 * - `entities`  : the ordered list of entities to render (one row per entity).
 * - `periods`   : per-entity period arrays, keyed by `entityKey`.
 * - `start`/`end`: the visible time window shared by the axis and all lanes.
 * - `rowKey`    : how to derive the entity's key (default: entity.id).
 * - `readonly`  : display-only table — turns off drag-to-create, edge-resize and
 *                 the delete ✕ (default false, so the bulk editor is unchanged).
 *                 Bars still emit `period-click`.
 * - `today`     : an inclusive day (`YYYY-MM-DD`) to mark with a vertical line
 *                 across all rows, when inside the window.
 *
 * Slots
 * -----
 * - `#entity { entity }` : left cell — fully wrapper-owned; no built-in row actions.
 * - `#period { segment, entity }` : forwarded to each TimelineLane's #period slot.
 * - `#periodTooltip { segment, entity }` : forwarded to each lane's #tooltip slot;
 *   omit for no tooltips.
 *
 * A period's own `tone` and `label` (see `lib/timeline.ts`) colour and name its bar.
 *
 * Models
 * ------
 * - `v-model:selection` : array of non-overlapping 1D `{ id, first_day, last_day }`
 *   inclusive-day ranges (the stack's public boundary — see `lib/timeline.ts`).
 *   Enforces non-overlap on every update. Driven by the drag gesture. Internally
 *   the component converts to/from a half-open drawing-coordinate working type
 *   (`DrawingRange` in `timelineTable.ts`) at the model boundary, via the shared
 *   `lib/timelineDays.ts` helper — drag/snap/overlap/edge-resize math stays
 *   half-open and untouched.
 *   Each range carries a unique `id` assigned when it is created.
 * - `v-model:activeId` : the id of the currently active (selected) range, or null.
 *   Creating a range sets it active. Clicking a committed overlay sets it active.
 *
 * Emits
 * -----
 * - `period-click { entity, period }` : re-emitted from each lane with entity context.
 *
 * Row alignment
 * ---------------------------
 * Each entity's left cell and its lane occupy ONE CSS-grid row
 * (`grid-template-columns: auto 1fr`, header in row 1, entity i in row i+2). The
 * lane renders in-flow and defines the row height; the entity cell stretches and
 * vertically-centers its content into the same row. Because the two share a grid
 * row, their tops are coupled — alignment holds in before/after/both modes with no
 * magic heights. All lanes receive the same start/end, so each builds an identical
 * scale — column alignment guaranteed without an injected scale object.
 *
 * Overlay layer
 * -------------
 * A single layer spans the lane rows beneath the axis (grid row `2 / span N`, column 2)
 * and carries `ref="trackRef"` — it is the width/offset measurement element and its
 * rect IS the lanes region. It hosts the vertical gridlines, the committed selection
 * overlays, and the drag ghost. The layer is `pointer-events-none` so empty timeline
 * space falls through to the lane grid items; each interactive child (overlay button,
 * edge handle, delete) re-enables pointer events.
 *
 * Drag selection (architect ruling)
 * ----------------------------------
 * The table attaches useElementWidth to the overlay layer (trackRef). Mousedown on
 * the root / move / up build a drag range via dragPixelsToRange (pure fn from
 * timelineTable.ts). Non-overlap is enforced via addNonOverlappingRange before
 * writing the v-model.
 *
 * Mousedown disambiguation
 * -------------------------
 * Mousedown bubbles to the root handler. It bails unless the pointer is within
 * trackRef's bounding rect (so drags can't start from the entity column or axis), and
 * bails if the target is inside an overlay or its edge handle — checked via
 * `event.target.closest('[data-selection-overlay]' / '[data-edge-handle]')`. This
 * prevents a new create-drag from starting when the user clicks or deletes an overlay.
 *
 * pure diff renderer (before/after handed in by wrapper).
 * 1D selection across all entities; roster subsetting is wrapper's job.
 * no injected scale; equal-width layout alignment.
 * windowing/clipping lives in TimelineLane.
 */
import { computed, ref, onMounted, onBeforeUnmount, useTemplateRef } from 'vue';
import type { TimelinePeriod } from '@/stock-components/lib/timeline';
import { inclusiveDaysToDrawingRange, drawingRangeToInclusiveDays, dayToUtcDate } from '@/stock-components/lib/timelineDays';
import { createTimelineScale } from '@/stock-components/lib/timelineScale';
import { useElementWidth } from '@/stock-components/lib/useElementWidth';
import { TimelineAxis } from '@/stock-components/primitives/TimelineAxis';
import { computeAxisTicks } from '@/stock-components/primitives/TimelineAxis';
import { TimelineLane } from '@/stock-components/patterns/TimelineLane';
import type { ClippedSegment } from '@/stock-components/patterns/TimelineLane';
import {
    timelineTableRoot,
    timelineTableEntityHeader,
    timelineTableTrack,
    timelineTableGridlineLayer,
    timelineTableAxisHeight,
    timelineTableSelectionOverlay,
    timelineTableSelectionOverlayActive,
    timelineTableDragOverlay,
    timelineTableDivider,
    timelineTableGridline,
    timelineTableDateReadout,
    timelineTableEdgeHandle,
    timelineTableEdgeHandleGrip,
    timelineTableEdgeHandleGripDot,
    timelineTableTodayMarker,
} from './timelineTable.styles';
import {
    dragPixelsToRange,
    addNonOverlappingRange,
    removeRangeById,
    formatDragReadout,
    moveRangeEdge,
    snapDateToTargets,
    collectSnapTargets,
    dayMarkerX,
} from './timelineTable';
import type { DrawingRange, EdgeKind } from './timelineTable';
import type { ComponentEnvironment } from '@/stock-components/lib/componentEnvironment';

import { useInjectedTranslate } from '@/stock-components/lib/translations.generated';

// ── Public types ──────────────────────────────────────────────────────────────

/**
 * One per-entity period entry for the `periods` prop.
 *
 * @public
 */
export type TimelineTablePeriodEntry<V> = {
    entityKey: string | number;
    before: TimelinePeriod<V>[];
    after?: TimelinePeriod<V>[];
};

/**
 * SelectionRange is the element type of `v-model:selection` — the stack's
 * public inclusive-day boundary. `id` is component-assigned; a
 * single-day selection is `first_day === last_day`. Internally the component
 * works with a half-open drawing-coordinate type (`DrawingRange` in
 * `timelineTable.ts`) and converts at the model boundary.
 *
 * @public
 */
export type SelectionRange = {
    id: string;
    first_day: string;
    last_day: string;
};

// ── Props ─────────────────────────────────────────────────────────────────────

const props = withDefaults(
    defineProps<{
        componentEnvironment: ComponentEnvironment;
        /** Ordered list of entities — one row per entity. */
        entities: TEntity[];
        /**
         * Per-entity period arrays, keyed by entityKey (architect ruling).
         * Entities with no matching entry get an empty lane.
         */
        periods: TimelineTablePeriodEntry<V>[];
        /** Left boundary of the visible time window. */
        start: Date;
        /** Right boundary of the visible time window. */
        end: Date;
        /**
         * How to derive the entity's row key.
         * Accepts a field name (keyof TEntity) or a function.
         * Defaults to `'id'`.
         */
        rowKey?: keyof TEntity | ((entity: TEntity) => string | number);
        /** Display-only: no drag-to-create, no edge-resize, no delete ✕. */
        readonly?: boolean;
        /** Inclusive day (`YYYY-MM-DD`) to mark across all rows. */
        today?: string;
    }>(),
    {
        // TEntity is unknown here, so its key cannot be named; the default reads entity.id.
        rowKey: 'id' as keyof TEntity,
        readonly: false,
        today: undefined,
    },
);
const t = useInjectedTranslate();


// ── Models ────────────────────────────────────────────────────────────────────

const selection = defineModel<SelectionRange[]>('selection', { default: () => [] });

const activeId = defineModel<string | null | undefined>('activeId');

// ── Emits ─────────────────────────────────────────────────────────────────────

const emit = defineEmits<{
    'period-click': [{ entity: TEntity; period: TimelinePeriod<V> }];
}>();

// ── Slots ─────────────────────────────────────────────────────────────────────

defineSlots<{
    /** Left cell — fully wrapper-owned; no built-in row actions. */
    entity(props: { entity: TEntity }): unknown;
    /** Forwarded to each lane's #period slot. */
    period(props: { segment: ClippedSegment<V>; entity: TEntity }): unknown;
    /** Forwarded to each lane's #tooltip slot. */
    periodTooltip(props: { segment: ClippedSegment<V>; entity: TEntity }): unknown;
    /**
     * Content rendered centered inside each committed selection overlay.
     * Receives `range` (the SelectionRange) and `active` (whether this
     * overlay is currently the activeId). Decorative — the element is
     * `aria-hidden` and `pointer-events-none` so it does not intercept
     * clicks or appear in the accessibility tree.
     */
    selectionLabel(props: { range: SelectionRange; active: boolean }): unknown;
}>();

/** Convert a committed public range to the internal drawing-coordinate working type. */
function toDrawingRange(range: SelectionRange): DrawingRange {
    const { from, to } = inclusiveDaysToDrawingRange(range.first_day, range.last_day);
    // A committed selection always has concrete (non-null) bounds.
    return { id: range.id, from: from!, to: to! };
}

/** Convert an internal drawing-coordinate range back to the public model type. */
function toSelectionRange(range: DrawingRange): SelectionRange {
    const { first_day, last_day } = drawingRangeToInclusiveDays(range.from, range.to);
    return { id: range.id, first_day: first_day!, last_day: last_day! };
}

/**
 * The committed selection converted to the internal half-open drawing-coordinate
 * working type. Every drag/snap/overlap/edge-resize computation below reads this
 * (never `selection.value` directly) so that math stays untouched by the public
 * boundary change; results are converted back to `SelectionRange` via
 * `toSelectionRange` before being written to the model.
 */
const drawingSelection = computed<DrawingRange[]>(() => selection.value.map(toDrawingRange));

// ── Row key ───────────────────────────────────────────────────────────────────

function getEntityKey(entity: TEntity): string | number {
    const key = props.rowKey;
    if (typeof key === 'function') return key(entity);
    return entity[key as keyof TEntity] as string | number;
}

// ── Periods lookup ────────────────────────────────────────────────────────────

// Keys are normalised to String on both sides: `entityKey` is typed `string | number`
// and `rowKey` often resolves to a numeric `entity.id`, so a raw Map lookup would
// miss (number 1 !== string '1') and silently render empty lanes.
const periodsByKey = computed<Map<string, TimelineTablePeriodEntry<V>>>(() => {
    const map = new Map<string, TimelineTablePeriodEntry<V>>();
    for (const entry of props.periods) {
        map.set(String(entry.entityKey), entry);
    }
    return map;
});

function getEntityPeriods(entity: TEntity): { before: TimelinePeriod<V>[]; after: TimelinePeriod<V>[] | undefined } {
    const key = String(getEntityKey(entity));
    const entry = periodsByKey.value.get(key);
    return { before: entry?.before ?? [], after: entry?.after };
}

// ── Track measurement (for drag-coordinate scale) ─────────────────────────────

const trackRef = ref<HTMLElement | null>(null);
const { width: trackWidth } = useElementWidth(trackRef);

const dragScale = computed(() => (trackWidth.value > 0 ? createTimelineScale(props.start, props.end, trackWidth.value) : null));

// ── Monotonic ID counter ──────────────────────────────────────────────────────

let nextRangeId = 1;

function generateRangeId(): string {
    return `sel-${nextRangeId++}`;
}

// ── Drag selection gesture ────────────────────────────────────────────────────

const isDragging = ref(false);
const dragStartPx = ref(0);
const dragCurrentPx = ref(0);

const dragRange = computed<{ from: Date; to: Date } | null>(() => {
    if (!isDragging.value || !dragScale.value) return null;
    if (Math.abs(dragCurrentPx.value - dragStartPx.value) < 1) return null;
    const raw = dragPixelsToRange(dragStartPx.value, dragCurrentPx.value, props.start, props.end, trackWidth.value);
    // Snap each end to the nearest meaningful target (both ends may snap — the
    // anchor can snap too). If both ends snap to the same target the range would
    // collapse/invert, so fall back to the raw unsnapped range in that case.
    const from = snapDateToTargets(raw.from, snapTargets.value, dragScale.value);
    const to = snapDateToTargets(raw.to, snapTargets.value, dragScale.value);
    if (from >= to) return raw;
    return { from, to };
});

const dragOverlayStyle = computed<Record<string, string> | null>(() => {
    if (!dragRange.value || !dragScale.value) return null;
    const left = dragScale.value.x(dragRange.value.from);
    const right = dragScale.value.x(dragRange.value.to);
    return {
        left: `${left}px`,
        width: `${Math.max(0, right - left)}px`,
        top: '0',
        bottom: '0',
    };
});

function getTrackOffsetX(event: MouseEvent): number {
    if (!trackRef.value) return 0;
    const rect = trackRef.value.getBoundingClientRect();
    return event.clientX - rect.left;
}

function handleTrackMouseDown(event: MouseEvent): void {
    if (!dragScale.value || !trackRef.value) return;
    if (props.readonly) return;
    if (event.button !== 0) return;
    // Bail unless the pointer is within the overlay layer's bounding rect. The layer
    // is pointer-events-none, so a mousedown on empty timeline space falls through to
    // the lane grid item and bubbles here — but a mousedown on the entity column or
    // the axis would too. This gate confines create-drags to the lanes region.
    const rect = trackRef.value.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) {
        return;
    }
    // Bail if the click is inside a committed overlay (including edge handles and delete button).
    // Edge handles call stopPropagation, so this guard is belt-and-suspenders.
    const target = event.target as Element | null;
    if (target?.closest('[data-selection-overlay]')) return;
    if (target?.closest('[data-edge-handle]')) return;
    isDragging.value = true;
    dragStartPx.value = getTrackOffsetX(event);
    dragCurrentPx.value = dragStartPx.value;
}

function handleTrackMouseMove(event: MouseEvent): void {
    if (isEdgeDragging.value) {
        handleTrackMouseMoveEdge(event);
        return;
    }
    if (!isDragging.value) return;
    dragCurrentPx.value = getTrackOffsetX(event);
}

function handleTrackMouseUp(): void {
    if (isEdgeDragging.value) {
        handleTrackMouseUpEdge();
        return;
    }
    if (!isDragging.value) return;

    // Capture dragRange.value BEFORE setting isDragging = false.
    // dragRange is a computed property that returns null when isDragging is false,
    // so reading it after the flag is cleared would always yield null.
    const range = dragRange.value;

    isDragging.value = false;

    if (!range) return;

    const newDrawingRange: DrawingRange = { id: generateRangeId(), ...range };
    const updated = addNonOverlappingRange(drawingSelection.value, newDrawingRange);
    if (updated !== drawingSelection.value) {
        selection.value = updated.map(toSelectionRange);
        activeId.value = newDrawingRange.id;
    }
}

function handleTrackMouseLeave(): void {
    if (isDragging.value) {
        isDragging.value = false;
    }
    if (isEdgeDragging.value) {
        isEdgeDragging.value = false;
        edgeDragRangeId.value = null;
        edgeDragEdge.value = null;
    }
}

// ── Edge-drag gesture ─────────────────────────────────────────────────────────

/**
 * Whether an edge-drag (resizing one side of an existing range) is in progress.
 * Mutually exclusive with the create-drag (`isDragging`).
 */
const isEdgeDragging = ref(false);
const edgeDragRangeId = ref<string | null>(null);
const edgeDragEdge = ref<EdgeKind | null>(null);
/** Pixel position of the dragged edge during an edge-drag (for live readout). */
const edgeDragCurrentPx = ref(0);

/**
 * Live date of the dragged edge (for the readout label).
 * Only non-null during an active edge-drag.
 */
const edgeDragDate = computed<Date | null>(() => {
    if (!isEdgeDragging.value || !dragScale.value) return null;
    return dragScale.value.date(edgeDragCurrentPx.value);
});

/**
 * Live previewed range for the range currently being edge-dragged.
 *
 * Applies the same clamping as `moveRangeEdge` (min-width, non-overlap) to the
 * current cursor position so the overlay geometry tracks the cursor in real time.
 * Returns null when no edge-drag is in progress.
 *
 * On mouseup, `moveRangeEdge` is called with the final cursor position to commit
 * the result — producing the exact same clamped value that was previewed.
 */
const edgeDragPreviewRange = computed<DrawingRange | null>(() => {
    if (!isEdgeDragging.value || !dragScale.value || !edgeDragRangeId.value || !edgeDragEdge.value) return null;
    // Snap the cursor date BEFORE moveRangeEdge (snap-then-clamp); moveRangeEdge
    // still applies its min-width + non-overlap clamping on top of the snapped date.
    const newDate = snapDateToTargets(dragScale.value.date(edgeDragCurrentPx.value), edgeSnapTargets.value, dragScale.value);
    const updated = moveRangeEdge(drawingSelection.value, edgeDragRangeId.value, edgeDragEdge.value, newDate);
    return updated.find(r => r.id === edgeDragRangeId.value) ?? null;
});

function handleEdgeHandleMouseDown(event: MouseEvent, rangeId: string, edge: EdgeKind): void {
    if (!dragScale.value) return;
    if (event.button !== 0) return;
    // Stop propagation so the track's mousedown handler does not start a create-drag.
    event.stopPropagation();
    isEdgeDragging.value = true;
    edgeDragRangeId.value = rangeId;
    edgeDragEdge.value = edge;
    edgeDragCurrentPx.value = getTrackOffsetX(event);
}

function handleTrackMouseMoveEdge(event: MouseEvent): void {
    if (!isEdgeDragging.value) return;
    edgeDragCurrentPx.value = getTrackOffsetX(event);
}

function handleTrackMouseUpEdge(): void {
    if (!isEdgeDragging.value) return;
    if (!dragScale.value || !edgeDragRangeId.value || !edgeDragEdge.value) {
        isEdgeDragging.value = false;
        edgeDragRangeId.value = null;
        edgeDragEdge.value = null;
        return;
    }

    // Snap-then-clamp: snap the cursor date to the nearest target (excluding the
    // dragged range's own edges) before moveRangeEdge applies min-width + non-overlap.
    const newDate = snapDateToTargets(dragScale.value.date(edgeDragCurrentPx.value), edgeSnapTargets.value, dragScale.value);
    const updated = moveRangeEdge(drawingSelection.value, edgeDragRangeId.value, edgeDragEdge.value, newDate);
    if (updated !== drawingSelection.value) {
        selection.value = updated.map(toSelectionRange);
    }

    isEdgeDragging.value = false;
    edgeDragRangeId.value = null;
    edgeDragEdge.value = null;
}

// ── Selection overlay geometry ────────────────────────────────────────────────

/**
 * Return the effective range to use for overlay geometry.
 *
 * During an edge-drag on this range, the previewed (live-clamped) range replaces
 * the committed range so the overlay edge follows the cursor in real time.
 * On mouseup, `moveRangeEdge` commits using the same clamping, so the preview
 * and the committed result are always identical.
 *
 * Returns a `DrawingRange` (half-open, pixel-math-ready) — geometry always
 * works in drawing coordinates, converting the committed public range via
 * `toDrawingRange` when no live preview applies.
 */
function effectiveRange(range: SelectionRange): DrawingRange {
    if (edgeDragPreviewRange.value && edgeDragRangeId.value === range.id) {
        return edgeDragPreviewRange.value;
    }
    return toDrawingRange(range);
}

function selectionRangeToStyle(range: SelectionRange): Record<string, string> {
    if (!dragScale.value) return {};
    const r = effectiveRange(range);
    const left = dragScale.value.x(r.from);
    const right = dragScale.value.x(r.to);
    return {
        left: `${left}px`,
        width: `${Math.max(0, right - left)}px`,
        top: '0',
        bottom: '0',
    };
}

// ── Overlay click / delete ─────────────────────────────────────────────────────

function handleOverlayClick(id: string): void {
    activeId.value = id;
}

function handleDeleteRange(id: string): void {
    const updated = removeRangeById(selection.value, id);
    if (updated !== selection.value) {
        selection.value = updated;
    }
    if (activeId.value === id) {
        activeId.value = null;
    }
}

// ── Today marker ──────────────────────────────────────────────────────────────

/** Pixel x of the `today` marker; null when unset, unmeasured or outside the window. */
const todayX = computed<number | null>(() => (props.today ? dayMarkerX(props.today, props.start, props.end, trackWidth.value) : null));

// ── Vertical gridlines ────────────────────────────────────────────────────────

/**
 * Pixel x-positions for the vertical gridlines, derived from the same tick math
 * as the axis. Computed only when trackWidth > 0 (matches axis own guard).
 */
const gridlineTicks = computed(() => (trackWidth.value > 0 ? computeAxisTicks(props.start, props.end, trackWidth.value) : []));

// ── Snap targets ──────────────────────────────────────────────────────────────

/**
 * De-duplicated union of meaningful snap targets for the drag gesture:
 *   1. period boundaries — every non-null from/to of every before/after period,
 *   2. month gridlines — the axis tick dates,
 *   3. window edges — every committed selection range's from/to.
 * A dragged edge near any of these (within SNAP_THRESHOLD_PX) locks onto it.
 */
const snapTargets = computed<Date[]>(() => {
    const periodBoundaries: Date[] = [];
    for (const entry of props.periods) {
        for (const period of entry.before) {
            const { from, to } = inclusiveDaysToDrawingRange(period.first_day, period.last_day);
            if (from) periodBoundaries.push(from);
            if (to) periodBoundaries.push(to);
        }
        for (const period of entry.after ?? []) {
            const { from, to } = inclusiveDaysToDrawingRange(period.first_day, period.last_day);
            if (from) periodBoundaries.push(from);
            if (to) periodBoundaries.push(to);
        }
    }

    const gridlineDates = gridlineTicks.value.map(tick => tick.date);

    const windowEdges: Date[] = [];
    for (const range of drawingSelection.value) {
        windowEdges.push(range.from, range.to);
    }

    return collectSnapTargets(periodBoundaries, gridlineDates, windowEdges);
});

/**
 * Snap targets for an edge-resize — the same union as `snapTargets` minus the
 * currently-dragged range's own two edges, so the edge doesn't stick to where it
 * already is. Falls back to `snapTargets` when nothing is being edge-dragged.
 */
const edgeSnapTargets = computed<Date[]>(() => {
    const draggedId = edgeDragRangeId.value;
    if (draggedId === null) return snapTargets.value;
    const dragged = drawingSelection.value.find(r => r.id === draggedId);
    if (!dragged) return snapTargets.value;
    const ownEdges = new Set([dragged.from.getTime(), dragged.to.getTime()]);
    return snapTargets.value.filter(d => !ownEdges.has(d.getTime()));
});

// ── Drag date readout helpers ─────────────────────────────────────────────────

/**
 * Inline style to position a date readout label at the left edge of an overlay.
 * The label is offset slightly inward so it's fully visible inside the overlay.
 */
function readoutStartStyle(left: number): Record<string, string> {
    return { left: `${left + 2}px`, right: 'auto' };
}

/**
 * Inline style to position a date readout label at the right edge of an overlay.
 */
function readoutEndStyle(right: number): Record<string, string> {
    return { right: `${right + 2}px`, left: 'auto' };
}

// ── Period-click forwarding ───────────────────────────────────────────────────

function handlePeriodClick(entity: TEntity, payload: { period: TimelinePeriod<V> }): void {
    emit('period-click', { entity, period: payload.period });
}

// ── Committed range readout formatting ─────────────────────────────────────────

/** Format a committed range's inclusive first_day for the overlay readout. */
function rangeReadoutStart(range: SelectionRange): string {
    return formatDragReadout(dayToUtcDate(range.first_day));
}

/** Format a committed range's inclusive last_day for the overlay readout. */
function rangeReadoutEnd(range: SelectionRange): string {
    return formatDragReadout(dayToUtcDate(range.last_day));
}

const root = useTemplateRef<HTMLElement>('root');
const trackListeners: [string, (event: MouseEvent) => void][] = [
    ['mousedown', handleTrackMouseDown],
    ['mousemove', handleTrackMouseMove],
    ['mouseup', handleTrackMouseUp],
    ['mouseleave', handleTrackMouseLeave],
];
onMounted(() => trackListeners.forEach(([type, listener]) => root.value?.addEventListener(type, listener as EventListener)));
onBeforeUnmount(() => trackListeners.forEach(([type, listener]) => root.value?.removeEventListener(type, listener as EventListener)));
</script>

<template>
    <!-- The root is a drag surface: its mouse listeners are attached in the script, so it is not a control. -->
    <div ref="root" :class="timelineTableRoot" style="grid-template-columns: auto 1fr" data-testid="timeline-table--root">
        <!-- ── Header row (grid row 1) ───────────────────────────────────── -->
        <!-- col 1: spacer aligned with the axis, carries the column divider -->
        <div
            :class="[timelineTableEntityHeader, timelineTableDivider]"
            style="grid-column: 1; grid-row: 1"
            data-testid="timeline-table--header-spacer"
            aria-hidden="true"
        />
        <!-- col 2: the axis cell -->
        <div :class="timelineTableAxisHeight" style="grid-column: 2; grid-row: 1" data-testid="timeline-table--axis-cell">
            <TimelineAxis :start="start" :end="end" class="h-full" />
        </div>

        <!-- ── Gridlines layer — BEHIND the lanes ────────────────────────── -->
        <!-- Same col-2 / rows-2..N+1 region as the overlay layer, but rendered
             BEFORE the per-entity rows so it stacks at the bottom (behind the
             opaque period bars). Reuses gridlineTicks (measured on the top layer),
             so gridlines stay pixel-aligned with the axis ticks. -->
        <div
            :class="timelineTableGridlineLayer"
            :style="{ gridColumn: 2, gridRow: `2 / span ${entities.length}` }"
            data-testid="timeline-table--gridlines"
            aria-hidden="true"
        >
            <div
                v-for="tick in gridlineTicks"
                :key="tick.date.toISOString()"
                :class="timelineTableGridline"
                :style="{ left: `${tick.x}px` }"
                aria-hidden="true"
            />
        </div>

        <!-- ── Per-entity rows (entity cell + lane share grid row i + 2) ──── -->
        <template v-for="(entity, i) in entities" :key="getEntityKey(entity)">
            <!-- Entity cell (col 1) — stretches to the lane's row height and
                 vertically-centers its content; carries the column divider.
                 `py-2` matches the lane cell so both stay the same height (shared
                 grid row → alignment holds) and gives symmetric vertical breathing
                 room inside the row. -->
            <div
                class="flex items-center min-h-10 px-3 py-2 text-sm font-medium text-foreground truncate border-e border-b border-border"
                :style="{ gridColumn: '1', gridRow: i + 2 }"
                data-testid="timeline-table--entity-cell"
            >
                <slot name="entity" :entity="entity">
                    {{ getEntityKey(entity) }}
                </slot>
            </div>

            <!-- Lane (col 2) — in-flow so it defines the shared row height.
                 border-b pairs with the entity cell's border-b to draw one
                 continuous hairline across the full row, separating users.
                 `py-2` (matching the entity cell) insets the lane from the row's
                 top/bottom so the Now/After sub-rows don't touch the border. -->
            <div
                class="relative min-w-0 py-2 border-b border-border"
                :style="{ gridColumn: '2', gridRow: i + 2 }"
                role="presentation"
                data-testid="timeline-table--lane-cell"
            >
                <TimelineLane
                    :componentEnvironment="componentEnvironment"
                    :before="getEntityPeriods(entity).before"
                    :after="getEntityPeriods(entity).after"
                    :start="start"
                    :end="end"
                    @period-click="p => handlePeriodClick(entity, p)"
                >
                    <template #period="{ segment }">
                        <slot name="period" :segment="segment" :entity="entity" />
                    </template>
                    <template v-if="$slots.periodTooltip" #tooltip="{ segment }">
                        <slot name="periodTooltip" :segment="segment" :entity="entity" />
                    </template>
                </TimelineLane>
            </div>
        </template>

        <!-- ── Overlay layer — spans all lane rows beneath the axis ───────── -->
        <!-- Column 2, grid row `2 / span N` where N = entities.length. The lane
             rows are implicit (created by per-item `grid-row: i+2` placement), so
             there's no explicit end line — a negative end line like `-1` resolves
             to line 1 and collapses the span onto the axis. `span N` is deterministic
             and tracks the real lane count. Carries trackRef (width/offset
             measurement); its rect IS the lanes region. pointer-events-none so empty
             space falls through to the lane grid items; interactive children re-enable
             events. -->
        <div
            ref="trackRef"
            :class="timelineTableTrack"
            :style="{ gridColumn: 2, gridRow: `2 / span ${entities.length}` }"
            data-testid="timeline-table--track"
        >
            <!-- Committed selection overlays — interactive buttons -->
            <button
                v-for="range in selection"
                :key="range.id"
                type="button"
                :class="[timelineTableSelectionOverlay, activeId === range.id ? timelineTableSelectionOverlayActive : '', 'absolute']"
                :style="selectionRangeToStyle(range)"
                :aria-label="t('stock-timeline-table-select-window', { from: rangeReadoutStart(range), to: rangeReadoutEnd(range) })"
                :aria-pressed="activeId === range.id"
                data-selection-overlay
                @click.stop="handleOverlayClick(range.id)"
            >
                <!-- Start (left) edge readout — shows live date while dragging, else static from -->
                <span v-if="dragScale" :class="timelineTableDateReadout" :style="readoutStartStyle(0)" aria-hidden="true">{{
                    isEdgeDragging && edgeDragRangeId === range.id && edgeDragEdge === 'start' && edgeDragDate
                        ? formatDragReadout(edgeDragDate)
                        : rangeReadoutStart(range)
                }}</span>
                <!-- End (right) edge readout — shows live date while dragging, else static to -->
                <span v-if="dragScale" :class="timelineTableDateReadout" :style="readoutEndStyle(0)" aria-hidden="true">{{
                    isEdgeDragging && edgeDragRangeId === range.id && edgeDragEdge === 'end' && edgeDragDate
                        ? formatDragReadout(edgeDragDate)
                        : rangeReadoutEnd(range)
                }}</span>

                <!-- Selection label slot — centered in the overlay, decorative only -->
                <!-- aria-hidden: the value is editable in the bottom panel, not here -->
                <span
                    class="absolute inset-0 flex items-center justify-center px-6 pointer-events-none overflow-hidden"
                    aria-hidden="true"
                    data-selection-label
                >
                    <span class="text-[11px] font-medium text-foreground/80 truncate leading-none select-none">
                        <slot name="selectionLabel" :range="range" :active="activeId === range.id" />
                    </span>
                </span>

                <!-- Start edge handle (left side).
                     role="button" + tabindex because <button> cannot nest inside <button>
                     (the outer overlay is itself a button for click-to-select). -->
                <div
                    v-if="!readonly"
                    :class="[timelineTableEdgeHandle, 'start-0']"
                    role="button"
                    tabindex="0"
                    :aria-label="t('stock-timeline-table-resize-window-start')"
                    data-edge-handle="start"
                    @mousedown.stop="handleEdgeHandleMouseDown($event, range.id, 'start')"
                    @click.stop
                >
                    <span :class="timelineTableEdgeHandleGrip" aria-hidden="true">
                        <span :class="timelineTableEdgeHandleGripDot" />
                        <span :class="timelineTableEdgeHandleGripDot" />
                        <span :class="timelineTableEdgeHandleGripDot" />
                    </span>
                </div>

                <!-- End edge handle (right side). -->
                <div
                    v-if="!readonly"
                    :class="[timelineTableEdgeHandle, 'end-0']"
                    role="button"
                    tabindex="0"
                    :aria-label="t('stock-timeline-table-resize-window-end')"
                    data-edge-handle="end"
                    @mousedown.stop="handleEdgeHandleMouseDown($event, range.id, 'end')"
                    @click.stop
                >
                    <span :class="timelineTableEdgeHandleGrip" aria-hidden="true">
                        <span :class="timelineTableEdgeHandleGripDot" />
                        <span :class="timelineTableEdgeHandleGripDot" />
                        <span :class="timelineTableEdgeHandleGripDot" />
                    </span>
                </div>

                <!-- Delete button — only visible on the active overlay -->
                <button
                    v-if="activeId === range.id && !readonly"
                    type="button"
                    class="absolute top-0.5 end-0.5 z-10 flex items-center justify-center w-4 h-4 rounded text-xs bg-primary text-primary-foreground leading-none"
                    :aria-label="t('stock-timeline-table-delete-window')"
                    @click.stop="handleDeleteRange(range.id)"
                >
                    ✕
                </button>
            </button>

            <!-- Today marker — a hairline across all rows at the given day -->
            <div
                v-if="todayX !== null"
                :class="timelineTableTodayMarker"
                :style="{ left: `${todayX}px` }"
                aria-hidden="true"
                data-testid="timeline-table--today-marker"
            />

            <!-- Drag ghost overlay (while dragging) — with date readout labels -->
            <div v-if="dragRange && dragOverlayStyle" :class="timelineTableDragOverlay" :style="dragOverlayStyle" aria-hidden="true">
                <span :class="timelineTableDateReadout" :style="readoutStartStyle(0)">
                    {{ formatDragReadout(dragRange.from) }}
                </span>
                <span :class="timelineTableDateReadout" :style="readoutEndStyle(0)">
                    {{ formatDragReadout(dragRange.to) }}
                </span>
            </div>
        </div>
    </div>
</template>
