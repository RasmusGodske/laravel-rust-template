/**
 * Test harness for the TimelineTable pattern.
 *
 * Mounts TimelineTable with typed Employee entities and exposes role/label-first
 * queries + interaction helpers. Tests talk to THIS, never to the DOM directly.
 *
 * happy-dom zero-geometry note
 * ----------------------------
 * ResizeObserver never fires in happy-dom, so measuredWidth stays 0 for TimelineAxis
 * and every TimelineLane — nothing is rendered. Geometry-dependent assertions (lane
 * position, pixel widths, selection overlay coords) are NOT made here. Instead:
 * - Structural tests: count axis containers, lane containers, entity cells.
 * - Selection tests: call commitRange() to write the model directly; assert the
 *   v-model ref value — never assert overlay pixel geometry.
 * - Math: unit-tested in timelineTable.test.ts with explicit inputs.
 */
import { vi } from 'vitest';
import { render, within, fireEvent } from '@testing-library/vue';
import type { RenderResult } from '@testing-library/vue';
import type { EdgeKind } from './timelineTable';
import { defineComponent, h, ref, nextTick } from 'vue';
import type { Component, Ref } from 'vue';
import TimelineTable from './TimelineTable.vue';
import type { TimelineTablePeriodEntry, SelectionRange } from './TimelineTable.vue';
import type { TimelinePeriod } from '@/stock-components/lib/timeline';
import { drawingRangeToInclusiveDays } from '@/stock-components/lib/timelineDays';

// ── Entity type used by all tests ─────────────────────────────────────────────

interface Employee {
    id: number;
    name: string;
    department: string;
}

// ── Fixture data ──────────────────────────────────────────────────────────────

const JAN = new Date('2024-01-01');
const JUL = new Date('2024-07-01');
const DEC = new Date('2024-12-31');

export const testEntities: Employee[] = [
    { id: 1, name: 'Alice', department: 'Engineering' },
    { id: 2, name: 'Bob', department: 'Sales' },
    { id: 3, name: 'Carol', department: 'Marketing' },
];

// Period fixtures build inclusive first_day/last_day via the shared stack
// helper from the same half-open {from, to} drawing pairs used before the
// boundary migration, so the fixtures' VISIBLE bars are unchanged.
function period(from: Date | null, to: Date | null, value: string): TimelinePeriod<string> {
    const { first_day, last_day } = drawingRangeToInclusiveDays(from, to);
    return { first_day, last_day, value };
}

export const testPeriods: TimelineTablePeriodEntry<string>[] = [
    {
        entityKey: 1,
        before: [period(JAN, JUL, '5%'), period(JUL, DEC, '8%')],
    },
    {
        entityKey: 2,
        before: [period(JAN, DEC, '6%')],
    },
    {
        entityKey: 3,
        before: [period(JAN, DEC, '7%')],
    },
];

export const testPeriodsWithAfter: TimelineTablePeriodEntry<string>[] = [
    {
        entityKey: 1,
        before: [period(JAN, JUL, '5%')],
        after: [period(JAN, JUL, '9%')],
    },
    {
        entityKey: 2,
        before: [period(JAN, DEC, '6%')],
        after: [period(JAN, DEC, '6%')],
    },
    {
        entityKey: 3,
        before: [period(JAN, DEC, '7%')],
        // No after → current state only
    },
];

// ── Harness type ──────────────────────────────────────────────────────────────

// NOT exported — internal to the harness; exporting trips the dead-code gate.
interface TimelineTableHarness extends RenderResult {
    container: HTMLElement;
    /** The reactive selection model ref for v-model round-trip assertions. */
    selectionRef: Ref<SelectionRange[]>;
    /** The reactive activeId model ref for v-model:activeId assertions. */
    activeIdRef: Ref<string | null>;
    /** The reactive period-click log (last payload). */
    lastPeriodClickRef: Ref<{ entity: Employee; period: TimelinePeriod<string> } | null>;
    /**
     * Read the text content rendered by the #selectionLabel slot for a given range.
     * Returns null if no label element is found for that overlay.
     */
    selectionLabelText(rangeId: string): string | null;
    /**
     * All entity cell elements (col-1 grid items, one per entity).
     * Queried by data-testid="timeline-table--entity-cell".
     */
    entityCells(): HTMLElement[];
    /**
     * All lane cell elements (col-2 grid items, one per entity). Each shares a
     * CSS grid row with the entity cell at the same index.
     * Queried by data-testid="timeline-table--lane-cell".
     */
    laneCells(): HTMLElement[];
    /**
     * All lane container elements (the TimelineLane roots inside the lane cells).
     * Queried by role="group" with aria-label="Timeline lane".
     */
    lanePresentations(): HTMLElement[];
    /**
     * The axis container element.
     * Queried by role="presentation" inside the axis height row.
     */
    axisContainer(): HTMLElement | null;
    /**
     * Directly write a range to the selection model (bypasses drag gesture,
     * which has zero geometry in happy-dom). Triggers a nextTick flush.
     */
    commitRange(range: SelectionRange): Promise<void>;
    /**
     * Click a committed overlay button by its aria-label substring.
     * Triggers a nextTick flush.
     */
    clickOverlay(rangeId: string): Promise<void>;
    /**
     * Click the delete button on the active overlay.
     * Triggers a nextTick flush.
     */
    clickDeleteActive(): Promise<void>;
    /**
     * Simulate dragging an edge handle by dispatching mouse events on the handle element.
     *
     * @param rangeId  - The id of the range whose edge to drag.
     * @param edge     - `"start"` or `"end"`.
     * @param deltaPx  - Pixel delta to apply (positive = right, negative = left).
     *
     * Because happy-dom has no geometry, the handle's getBoundingClientRect returns
     * zeros. We dispatch mousedown on the handle, then synthesise a mousemove on the
     * track with clientX = deltaPx (i.e. offset relative to the zero-origin track), and
     * finally mouseup. The scale converts px→date using the harness's configured
     * trackWidth (injected via options).
     *
     * Note: since happy-dom geometry is zero, `dragEdge` tests verify that:
     *   - Only the dragged edge changes (`from` or `to`).
     *   - The range id is preserved.
     *   - The other edge and the other ranges are unchanged.
     * Pixel-to-date conversions are verified by the pure-math `moveRangeEdge` tests.
     */
    dragEdge(rangeId: string, edge: EdgeKind, deltaPx: number): Promise<void>;
    /**
     * Begin an edge drag (mousedown + mousemove) WITHOUT dispatching mouseup.
     *
     * Useful for asserting mid-drag live preview state — e.g. that the overlay
     * geometry updates before the commit. Call `finishEdgeDrag` afterward to
     * complete the gesture, or `cancelEdgeDrag` to dispatch a mouseleave.
     *
     * Returns a teardown function that restores track.getBoundingClientRect.
     * The test MUST call `finishEdgeDrag` or `cancelEdgeDrag` after this or
     * the gesture state will leak into subsequent tests.
     */
    startEdgeDrag(rangeId: string, edge: EdgeKind, deltaPx: number): Promise<() => void>;
    /**
     * Complete an in-progress edge drag by dispatching mouseup on the track.
     * Must be called after `startEdgeDrag`.
     */
    finishEdgeDrag(): Promise<void>;
    /**
     * Read the current inline style of the committed overlay for a given range.
     * Returns null if the overlay element is not found.
     */
    overlayStyle(rangeId: string): Record<string, string> | null;
}

/**
 * Make every element report `widthPx` from getBoundingClientRect so the table,
 * axis and lanes measure a non-zero width (happy-dom otherwise reports 0 and
 * renders no bars). Call BEFORE mounting; returns a restore function.
 */
export function stubLayoutWidth(widthPx: number): () => void {
    const spy = vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({
        left: 0,
        right: widthPx,
        top: 0,
        bottom: 1000,
        width: widthPx,
        height: 1000,
        x: 0,
        y: 0,
        toJSON: () => ({}),
    });
    return () => spy.mockRestore();
}

// ── Mount options ─────────────────────────────────────────────────────────────

// NOT exported — internal to the harness.
interface MountOptions {
    entities?: Employee[];
    periods?: TimelineTablePeriodEntry<string>[];
    start?: Date;
    end?: Date;
    initialSelection?: SelectionRange[];
    initialActiveId?: string | null;
    entitySlotContent?: (entity: Employee) => string;
    /**
     * Simulated track pixel width for edge-drag tests (default: 1000).
     * Used to inject a known width so `dragEdge` can compute meaningful date offsets.
     */
    trackWidthPx?: number;
    /**
     * Optional label content function for the #selectionLabel slot.
     * Receives the range and returns a string label to render.
     */
    selectionLabelContent?: (range: SelectionRange) => string | null;
    /** Display-only mode (no drag-create, edge handles or delete). */
    readonly?: boolean;
    /** Inclusive day to mark with the today line. */
    today?: string;
}

// ── Mount helper ──────────────────────────────────────────────────────────────

export function mountTimelineTable(opts: MountOptions = {}): TimelineTableHarness {
    const {
        entities = testEntities,
        periods = testPeriods,
        start = JAN,
        end = DEC,
        initialSelection = [],
        initialActiveId = null,
        entitySlotContent,
        trackWidthPx = 1000,
        selectionLabelContent,
        readonly,
        today,
    } = opts;

    const selectionRef = ref<SelectionRange[]>([...initialSelection]);
    const activeIdRef = ref<string | null>(initialActiveId);
    const lastPeriodClickRef = ref<{ entity: Employee; period: TimelinePeriod<string> } | null>(null);

    const slots: Record<string, unknown> = {};
    if (entitySlotContent) {
        slots['entity'] = ({ entity }: { entity: Employee }) => h('span', { 'data-entity-name': entity.name }, entitySlotContent(entity));
    }
    if (selectionLabelContent) {
        slots['selectionLabel'] = ({ range }: { range: SelectionRange }) => {
            const label = selectionLabelContent(range);
            return label ? h('span', { 'data-testid': 'harness-label' }, label) : null;
        };
    }

    const Wrapper = defineComponent({
        setup() {
            return () =>
                h(
                    TimelineTable as Component,
                    {
                        entities,
                        periods,
                        start,
                        end,
                        readonly,
                        today,
                        selection: selectionRef.value,
                        'onUpdate:selection': (v: SelectionRange[]) => {
                            selectionRef.value = v;
                        },
                        activeId: activeIdRef.value,
                        'onUpdate:activeId': (v: string | null) => {
                            activeIdRef.value = v;
                        },
                        'onPeriod-click': (payload: { entity: Employee; period: TimelinePeriod<string> }) => {
                            lastPeriodClickRef.value = payload;
                        },
                    },
                    slots,
                );
        },
    });

    const utils = render(Wrapper);

    return {
        ...utils,
        container: utils.container as HTMLElement,
        selectionRef,
        activeIdRef,
        lastPeriodClickRef,

        entityCells(): HTMLElement[] {
            // Entity cells are the col-1 grid items (one per entity), each tagged with
            // data-testid="timeline-table--entity-cell". The entity cell and its lane
            // share a CSS grid row, so they're siblings of the root, not nested in a
            // left-column wrapper.
            return Array.from(utils.container.querySelectorAll('[data-testid="timeline-table--entity-cell"]')) as HTMLElement[];
        },

        laneCells(): HTMLElement[] {
            // Lane cells are the col-2 grid items (one per entity), each tagged with
            // data-testid="timeline-table--lane-cell". Each shares a grid row with its
            // entity cell at the same index.
            return Array.from(utils.container.querySelectorAll('[data-testid="timeline-table--lane-cell"]')) as HTMLElement[];
        },

        lanePresentations(): HTMLElement[] {
            // Lanes render with "Timeline lane" (single-row) or "Timeline lane diff"
            // (two-row diff mode, when after is provided). Count both.
            return Array.from(utils.container.querySelectorAll('[aria-label="Timeline lane"], [aria-label="Timeline lane diff"]')) as HTMLElement[];
        },

        axisContainer(): HTMLElement | null {
            return (utils.container.querySelector('[role="presentation"]') as HTMLElement) ?? null;
        },

        async commitRange(range: SelectionRange): Promise<void> {
            selectionRef.value = [...selectionRef.value, range];
            await nextTick();
        },

        async clickOverlay(rangeId: string): Promise<void> {
            // Find the overlay button whose data-selection-overlay matches our range id.
            // The button carries aria-label="Select window {from}–{to}" — we find it by
            // the data-selection-overlay attribute and match the id via the aria-pressed state.
            // Since happy-dom has no geometry, overlays render but we can query them by role.
            const overlays = Array.from(utils.container.querySelectorAll('[data-selection-overlay]')) as HTMLElement[];
            // Find by matching range id stored in the selection — since we can't match by
            // aria-label text in this helper (format depends on dates), we locate the overlay
            // by its position in the rendered list which corresponds to selectionRef order.
            const idx = selectionRef.value.findIndex(r => r.id === rangeId);
            if (idx === -1 || !overlays[idx]) return;
            fireEvent.click(overlays[idx]);
            await nextTick();
        },

        async clickDeleteActive(): Promise<void> {
            const deleteBtn = within(utils.container as HTMLElement).queryByRole('button', {
                name: 'Delete window',
            });
            if (deleteBtn) {
                fireEvent.click(deleteBtn);
                await nextTick();
            }
        },

        async dragEdge(rangeId: string, edge: EdgeKind, deltaPx: number): Promise<void> {
            // Find the edge handle for the given range.
            // Overlays are rendered in selection order; find the overlay index first.
            const overlays = Array.from(utils.container.querySelectorAll('[data-selection-overlay]')) as HTMLElement[];
            const idx = selectionRef.value.findIndex(r => r.id === rangeId);
            if (idx === -1 || !overlays[idx]) return;

            const overlay = overlays[idx];
            const handle = overlay.querySelector(`[data-edge-handle="${edge}"]`) as HTMLElement | null;
            if (!handle) return;

            // Patch getBoundingClientRect on the track so the component's
            // getTrackOffsetX returns a meaningful value. happy-dom always returns
            // zeros; override for the duration of this drag.
            const track = utils.container.querySelector('[data-testid="timeline-table--track"]') as HTMLElement | null;
            const originalRect = track?.getBoundingClientRect.bind(track);
            if (track) {
                track.getBoundingClientRect = () => ({
                    left: 0,
                    right: trackWidthPx,
                    top: 0,
                    bottom: 0,
                    width: trackWidthPx,
                    height: 0,
                    x: 0,
                    y: 0,
                    toJSON: () => ({}),
                });
            }

            // Also seed the track width via ResizeObserver-like dispatch so the
            // component's dragScale is non-null. We do this by firing a resize
            // event on the track element if needed.
            // For the test, we rely on the component having a non-zero trackWidth via
            // the ResizeObserver. Since happy-dom doesn't fire ResizeObserver, we
            // must directly trigger the gesture with clientX values and accept that
            // dragScale may be null (which means the mousemove will compute deltaPx
            // from 0 origin). The test assertions verify model changes rather than
            // exact pixel-to-date math.

            // Find the starting x for this edge handle (left edge → 0px from track
            // start in happy-dom zero geometry; right edge similarly).
            const startClientX = edge === 'start' ? 0 : trackWidthPx;
            const endClientX = startClientX + deltaPx;

            // Dispatch mousedown on the handle.
            fireEvent.mouseDown(handle, { button: 0, clientX: startClientX });
            await nextTick();

            // Dispatch mousemove on the track.
            if (track) {
                fireEvent.mouseMove(track, { clientX: endClientX });
                await nextTick();
            }

            // Dispatch mouseup on the track.
            if (track) {
                fireEvent.mouseUp(track, { clientX: endClientX });
                await nextTick();
            }

            // Restore original getBoundingClientRect.
            if (track && originalRect) {
                track.getBoundingClientRect = originalRect;
            }
        },

        async startEdgeDrag(rangeId: string, edge: EdgeKind, deltaPx: number): Promise<() => void> {
            const overlays = Array.from(utils.container.querySelectorAll('[data-selection-overlay]')) as HTMLElement[];
            const idx = selectionRef.value.findIndex(r => r.id === rangeId);
            if (idx === -1 || !overlays[idx]) return () => {};

            const overlay = overlays[idx];
            const handle = overlay.querySelector(`[data-edge-handle="${edge}"]`) as HTMLElement | null;
            if (!handle) return () => {};

            const track = utils.container.querySelector('[data-testid="timeline-table--track"]') as HTMLElement | null;
            const originalRect = track?.getBoundingClientRect.bind(track);
            if (track) {
                track.getBoundingClientRect = () => ({
                    left: 0,
                    right: trackWidthPx,
                    top: 0,
                    bottom: 0,
                    width: trackWidthPx,
                    height: 0,
                    x: 0,
                    y: 0,
                    toJSON: () => ({}),
                });
            }

            const startClientX = edge === 'start' ? 0 : trackWidthPx;
            const endClientX = startClientX + deltaPx;

            // Mousedown on handle — starts the edge-drag state machine.
            fireEvent.mouseDown(handle, { button: 0, clientX: startClientX });
            await nextTick();

            // Mousemove on track — updates edgeDragCurrentPx, triggering live preview.
            if (track) {
                fireEvent.mouseMove(track, { clientX: endClientX });
                await nextTick();
            }

            // Return teardown that restores getBoundingClientRect.
            return () => {
                if (track && originalRect) {
                    track.getBoundingClientRect = originalRect;
                }
            };
        },

        async finishEdgeDrag(): Promise<void> {
            const track = utils.container.querySelector('[data-testid="timeline-table--track"]') as HTMLElement | null;
            if (track) {
                fireEvent.mouseUp(track);
                await nextTick();
            }
        },

        overlayStyle(rangeId: string): Record<string, string> | null {
            const overlays = Array.from(utils.container.querySelectorAll('[data-selection-overlay]')) as HTMLElement[];
            const idx = selectionRef.value.findIndex(r => r.id === rangeId);
            if (idx === -1 || !overlays[idx]) return null;
            const el = overlays[idx];
            // Parse the inline style attribute string into a Record.
            // (happy-dom's CSSStyleDeclaration is not iterable, so we read
            //  the raw attribute value instead of iterating el.style.)
            const styleAttr = el.getAttribute('style') ?? '';
            const result: Record<string, string> = {};
            for (const declaration of styleAttr.split(';')) {
                const colonIdx = declaration.indexOf(':');
                if (colonIdx === -1) continue;
                const prop = declaration.slice(0, colonIdx).trim();
                const val = declaration.slice(colonIdx + 1).trim();
                if (prop) result[prop] = val;
            }
            return result;
        },

        selectionLabelText(rangeId: string): string | null {
            const overlays = Array.from(utils.container.querySelectorAll('[data-selection-overlay]')) as HTMLElement[];
            const idx = selectionRef.value.findIndex(r => r.id === rangeId);
            if (idx === -1 || !overlays[idx]) return null;
            const labelEl = overlays[idx].querySelector('[data-selection-label]');
            return labelEl ? (labelEl.textContent ?? '').trim() : null;
        },
    } as unknown as TimelineTableHarness;
}

// NOTE: `click` helper intentionally omitted — TimelineTable tests use commitRange
// (bypassing drag geometry) and structural assertions; no direct click-element helper needed.
