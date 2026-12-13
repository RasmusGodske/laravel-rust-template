import { computed, nextTick, onScopeDispose, ref, shallowRef, watch, type ComputedRef, type InjectionKey, type Ref, type ShallowRef } from 'vue';
import type { TimelineBucket, TimelineChange, TimelineScale } from '@/stock-components/lib/timeline';
import { readTimelineBucket } from '@/stock-components/lib/timelineBuckets';
import {
    editPeriodGrid,
    extendPeriodGridRange,
    normalizePeriodGridChanges,
    periodGridAutoscroll,
    periodGridBucketAt,
    periodGridBuckets,
    periodGridChangeOrder,
    periodGridEditedPeriods,
    periodGridRangeBetween,
    periodGridRangeSpan,
    periodGridRowChanges,
    periodGridWholePeriodRange,
    resizePeriodGridRange,
    samePeriodGridChanges,
    type PeriodGridBucket,
    type PeriodGridChange,
    type PeriodGridPartDraft,
    type PeriodGridRange,
} from './periodGridEditing';
import { PERIOD_GRID_LABEL_WIDTH, type PeriodGridCellLayout, type PeriodGridRow, type PeriodGridView } from './periodGridLayout';
import { periodGridRevealScroll } from './periodGridScroll';

/** How long Copy link reads "Link copied". */
const COPIED_FOR = 2000;

/**
 * The open editor: the value editor over a range of a row, or the
 * several-values editor over one bucket. `text` and `drafts` are what has been
 * typed so far.
 */
export type PeriodGridEditorState<V> =
    | { kind: 'range'; rowKey: string; range: PeriodGridRange; text: string }
    | { kind: 'parts'; rowKey: string; bucket: TimelineBucket; drafts: PeriodGridPartDraft<V>[] };

/** The change the changes bar stepped to: its place in the step order, and the change. */
export interface PeriodGridStep<V> {
    position: number;
    change: PeriodGridChange<V>;
}

/**
 * Everything about editing a PeriodGrid that the lanes, the editors and the
 * changes bar share: the changes, which values are shown, the open editor, a drag
 * in progress, the stepped change, and the gestures.
 */
export interface PeriodGridEditing<V> {
    /** Whether anything can be edited at all (the grid isn't read-only). */
    enabled: Ref<boolean>;
    /** Whether the values shown can be edited now (editing is enabled and the edited values show). */
    canEdit: ComputedRef<boolean>;
    /** The minimal list of unsaved changes. */
    changes: ComputedRef<PeriodGridChange<V>[]>;
    /** The rows with the changes applied; a row without changes is the given row. */
    editedRows: ComputedRef<PeriodGridRow<V>[]>;
    /** Which values the grid shows: the saved ones, or the edited ones. */
    showing: Ref<'before' | 'after'>;
    editor: ShallowRef<PeriodGridEditorState<V> | null>;
    pointerTarget: ShallowRef<{ rowKey: string; x: number } | null>;
    pointerTargetElement: ShallowRef<HTMLElement | null>;
    /** The range a drag in progress covers. */
    drag: ShallowRef<{ rowKey: string; range: PeriodGridRange } | null>;
    step: ComputedRef<PeriodGridStep<V> | null>;
    /** Whether Copy link reads "Link copied". */
    copied: Ref<boolean>;
    /** The element the open editor sits next to, and the one the step card does. */
    editorAnchor: ShallowRef<HTMLElement | null>;
    stepAnchor: ShallowRef<HTMLElement | null>;
    /** The open editor's panel, so a gesture on the lanes can hand the keyboard back to it. */
    editorPanel: ShallowRef<HTMLElement | null>;
    scale: Ref<TimelineScale>;
    /** The grid's scrolling viewport; pointer gestures inside it belong to the lanes, not "outside" an editor. */
    viewport: Ref<HTMLElement | null>;
    row: (rowKey: string) => PeriodGridRow<V> | undefined;
    savedRow: (rowKey: string) => PeriodGridRow<V> | undefined;
    rowChanges: (rowKey: string) => PeriodGridChange<V>[];
    /** The buckets of a row over the grid's years. */
    buckets: (rowKey: string) => PeriodGridBucket[];
    format: (value: V) => string;
    setText: (text: string) => void;
    setRange: (range: PeriodGridRange) => void;
    setDraft: (index: number, text: string) => void;
    close: () => void;
    /** Give the keyboard back to where the editor was opened from (the editor closed). */
    restoreFocus: () => void;
    /** Write edits to a row as changes, and close the editor. */
    commit: (rowKey: string, edits: TimelineChange<V>[]) => void;
    discard: () => void;
    stepBy: (direction: 1 | -1) => void;
    copyLink: () => unknown;
    scrollTo: (x: number) => void;
    lanePointerDown: (row: PeriodGridRow<V>, event: PointerEvent) => void;
    laneClick: (row: PeriodGridRow<V>, event: MouseEvent) => void;
    laneDoubleClick: (row: PeriodGridRow<V>, event: MouseEvent) => void;
    laneKeydown: (row: PeriodGridRow<V>, cells: PeriodGridCellLayout<V>[], event: KeyboardEvent) => void;
    handlePointerDown: (side: 'start' | 'end', event: PointerEvent) => void;
    openBucket: (rowKey: string, bucket: TimelineBucket) => void;
    openCell: (rowKey: string, cell: PeriodGridCellLayout<V>) => void;
    moveHandle: (side: 'start' | 'end', bucket: TimelineBucket) => boolean;
}

export const periodGridEditingKey: InjectionKey<PeriodGridEditing<unknown>> = Symbol('PeriodGridEditing');

interface PeriodGridEditingOptions<V> {
    rows: Ref<PeriodGridRow<V>[]>;
    /** The bound `v-model:changes` (undefined until the grid's own state takes over). */
    model: Ref<PeriodGridChange<V>[] | undefined>;
    enabled: Ref<boolean>;
    firstYear: Ref<number>;
    lastYear: Ref<number>;
    scale: Ref<TimelineScale>;
    viewport: Ref<HTMLElement | null>;
    /** The part of the lanes in view. */
    view: Ref<PeriodGridView>;
    /** A value as text, in full. */
    format: (value: V) => string;
    /** Copy link: the page builds the link; `copied` tells the grid it worked. What the page's handler returns is handed back. */
    onCopyLink: (payload: { changes: PeriodGridChange<V>[]; copied: () => void }) => unknown;
}

/**
 * The editing state of a PeriodGrid and the gestures that change it. The pure
 * decisions are in `periodGridEditing.ts`; this keeps the state and turns pointer
 * and keyboard events into them.
 *
 * Lanes report gestures with their own row, so no cell carries a listener for
 * editing; a drag or a handle follows the pointer on the document only while
 * the button is down.
 */
export function usePeriodGridEditing<V>(options: PeriodGridEditingOptions<V>): PeriodGridEditing<V> {
    const { rows, model, enabled, scale, viewport } = options;

    const changes = computed(() => normalizePeriodGridChanges(rows.value, model.value ?? []));

    // Pages may pass changes that aren't minimal (from a link, or after removing
    // one); hand back the minimal list once, so the page and the grid agree.
    watch(
        changes,
        minimal => {
            if (!samePeriodGridChanges(minimal, model.value ?? [])) {
                model.value = minimal;
            }
        },
        { immediate: true },
    );

    // An edited row stays the same object while its changes do, so editing one
    // row doesn't lay the others out again.
    const edited = new WeakMap<PeriodGridRow<V>, { own: PeriodGridChange<V>[]; row: PeriodGridRow<V> }>();
    const editedRows = computed(() =>
        rows.value.map(row => {
            const own = periodGridRowChanges(changes.value, row.key);

            if (own.length === 0) {
                return row;
            }

            const cached = edited.get(row);

            if (cached && samePeriodGridChanges(cached.own, own)) {
                return cached.row;
            }

            const editedRow = { ...row, periods: periodGridEditedPeriods(row.periods, own) };
            edited.set(row, { own, row: editedRow });

            return editedRow;
        }),
    );

    const showing = ref<'before' | 'after'>('after');
    const canEdit = computed(() => enabled.value && showing.value === 'after');
    const editor = shallowRef<PeriodGridEditorState<V> | null>(null);
    const drag = shallowRef<{ rowKey: string; range: PeriodGridRange } | null>(null);
    const pointerTarget = shallowRef<{ rowKey: string; x: number } | null>(null);
    const pointerTargetElement = shallowRef<HTMLElement | null>(null);
    const stepPosition = ref<number | null>(null);
    const copied = ref(false);
    const editorAnchor = shallowRef<HTMLElement | null>(null);
    const stepAnchor = shallowRef<HTMLElement | null>(null);
    const editorPanel = shallowRef<HTMLElement | null>(null);

    const order = computed(() => periodGridChangeOrder(rows.value, changes.value));
    const step = computed<PeriodGridStep<V> | null>(() => {
        const position = stepPosition.value;
        const index = position === null ? undefined : order.value[position];

        return position === null || index === undefined ? null : { position, change: changes.value[index]! };
    });

    // Without changes there is nothing to compare or step through.
    watch(
        () => changes.value.length,
        (count, before) => {
            if (count === 0) {
                showing.value = 'after';
            }

            if (count !== before) {
                stepPosition.value = null;
            }
        },
    );

    watch(canEdit, can => {
        if (!can) {
            editor.value = null;
        }
    });

    let copiedTimer: ReturnType<typeof setTimeout> | undefined;
    // A click that ends a drag or a handle drag isn't a click on a bucket.
    let suppressClick = false;
    let pointerCleanup: (() => void) | null = null;
    // The autoscroll loop of a handle drag; cancelled with the drag, and on unmount.
    let autoscrollFrame = 0;
    // Where the editor was opened from, so closing it hands the keyboard back there.
    let origin: { lane: Element; cellKey: string | null } | null = null;

    const row = (rowKey: string) => editedRows.value.find(candidate => candidate.key === rowKey);
    const savedRow = (rowKey: string) => rows.value.find(candidate => candidate.key === rowKey);
    const rowChanges = (rowKey: string) => periodGridRowChanges(changes.value, rowKey);
    const buckets = (rowKey: string) => {
        const found = rows.value.find(candidate => candidate.key === rowKey);

        return found ? periodGridBuckets(found.recurrence, options.firstYear.value, options.lastYear.value, scale.value) : [];
    };

    /** The lane pixel under the pointer, from the lane cell the event came from. */
    function laneX(lane: Element, clientX: number): number {
        return clientX - lane.getBoundingClientRect().left;
    }

    function openOn(rowKey: string, bucket: TimelineBucket, range: PeriodGridRange): void {
        const shown = row(rowKey);

        if (!shown) {
            return;
        }

        const reading = readTimelineBucket(shown.periods, bucket);

        if (reading.kind === 'several') {
            editor.value = {
                kind: 'parts',
                rowKey,
                bucket,
                drafts: reading.parts.map(part => ({ part, text: part.value === null ? '' : options.format(part.value) })),
            };

            return;
        }

        editor.value = {
            kind: 'range',
            rowKey,
            range,
            text: reading.kind === 'single' ? options.format(reading.period.value) : '',
        };
        // An editor already open stays mounted on the new range; take the keyboard to it.
        refocusEditor();
    }

    function lanePointerDown(laneRow: PeriodGridRow<V>, event: PointerEvent): void {
        if (event.button !== 0 || event.shiftKey || !canEdit.value) {
            return;
        }

        const lane = event.currentTarget as Element;
        const laneBuckets = buckets(laneRow.key);
        const start = periodGridBucketAt(laneBuckets, laneX(lane, event.clientX));
        const cellKey = cellKeyOf(event.target);
        let end = start;

        const move = (moveEvent: PointerEvent) => {
            const index = periodGridBucketAt(laneBuckets, laneX(lane, moveEvent.clientX));

            if (index !== end) {
                end = index;
                drag.value = { rowKey: laneRow.key, range: periodGridRangeBetween(laneBuckets, start, end) };
            }
        };
        const up = () => {
            stopFollowing();

            if (drag.value === null) {
                return;
            }

            const lo = Math.min(start, end);
            drag.value = null;
            suppressNextClick();
            origin = { lane, cellKey };
            openOn(laneRow.key, laneBuckets[lo]!, periodGridRangeBetween(laneBuckets, start, end));

            // A drag always edits a range, even when its first bucket holds several values.
            if (editor.value?.kind === 'parts') {
                editor.value = { kind: 'range', rowKey: laneRow.key, range: periodGridRangeBetween(laneBuckets, start, end), text: '' };
            }
        };

        // A cancelled touch drops the drag without opening anything.
        const cancel = () => {
            stopFollowing();
            drag.value = null;
        };

        follow(move, up, cancel);
    }

    function laneClick(laneRow: PeriodGridRow<V>, event: MouseEvent): void {
        stepPosition.value = null;

        if (suppressClick || !canEdit.value) {
            return;
        }

        const laneBuckets = buckets(laneRow.key);
        const index = periodGridBucketAt(laneBuckets, laneX(event.currentTarget as Element, event.clientX));
        const bucket = laneBuckets[index];
        const open = editor.value;

        if (!bucket) {
            return;
        }

        if (event.shiftKey && open?.kind === 'range' && open.rowKey === laneRow.key) {
            const reading = readTimelineBucket(row(laneRow.key)?.periods ?? [], bucket);

            if (reading.kind !== 'several') {
                editor.value = { ...open, range: extendPeriodGridRange(open.range, bucket) };
                refocusEditor();

                return;
            }
        }

        origin = { lane: event.currentTarget as Element, cellKey: cellKeyOf(event.target) };
        openOn(laneRow.key, bucket, { first_day: bucket.first_day, last_day: bucket.last_day });
    }

    function laneDoubleClick(laneRow: PeriodGridRow<V>, event: MouseEvent): void {
        const open = editor.value;

        if (!canEdit.value || open?.kind !== 'range' || open.rowKey !== laneRow.key) {
            return;
        }

        const laneBuckets = buckets(laneRow.key);
        const bucket = laneBuckets[periodGridBucketAt(laneBuckets, laneX(event.currentTarget as Element, event.clientX))];
        const reading = bucket ? readTimelineBucket(row(laneRow.key)?.periods ?? [], bucket) : null;

        if (reading?.kind !== 'single') {
            return;
        }

        const whole = periodGridWholePeriodRange(reading.period, laneRow.recurrence);

        if (whole) {
            editor.value = { ...open, range: whole, text: options.format(reading.period.value) };
            refocusEditor();
        }
    }

    function laneKeydown(laneRow: PeriodGridRow<V>, cells: PeriodGridCellLayout<V>[], event: KeyboardEvent): void {
        if ((event.key !== 'Enter' && event.key !== ' ') || !canEdit.value) {
            return;
        }

        const key = (event.target as Element).closest('[data-cell-key]')?.getAttribute('data-cell-key');
        const cell = cells.find(candidate => candidate.key === key);

        if (!cell) {
            return;
        }

        event.preventDefault();
        openCellIn(laneRow.key, cell, event.currentTarget as Element);
    }

    /** The lane cell of a row, found by its row's test id (no event to take it from). */
    function laneOf(rowKey: string): Element | null {
        const tableRow = [...(viewport.value?.querySelectorAll('tbody > tr') ?? [])].find(
            candidate => candidate.getAttribute('data-testid') === `period-grid--row-${rowKey}`,
        );

        return tableRow?.querySelector('td') ?? null;
    }

    function openCellIn(rowKey: string, cell: PeriodGridCellLayout<V>, lane: Element | null): void {
        origin = lane ? { lane, cellKey: cell.key } : null;
        const laneBuckets = buckets(rowKey);
        const first = periodGridBucketAt(laneBuckets, cell.left + 1);
        const last = periodGridBucketAt(laneBuckets, cell.left + cell.width - 1);

        openOn(rowKey, laneBuckets[first]!, periodGridRangeBetween(laneBuckets, first, last));
    }

    function openCell(rowKey: string, cell: PeriodGridCellLayout<V>): void {
        if (canEdit.value) {
            stepPosition.value = null;
            openCellIn(rowKey, cell, laneOf(rowKey));
        }
    }

    function openBucket(rowKey: string, bucket: TimelineBucket): void {
        if (!canEdit.value) {
            return;
        }

        stepPosition.value = null;
        const lane = laneOf(rowKey);
        origin = lane ? { lane, cellKey: null } : null;
        openOn(rowKey, bucket, { first_day: bucket.first_day, last_day: bucket.last_day });
    }

    /** Move one end of the open range to a bucket of its row; false when no range is open. */
    function moveHandle(side: 'start' | 'end', bucket: TimelineBucket): boolean {
        const current = editor.value;

        if (current?.kind !== 'range') {
            return false;
        }

        const laneBuckets = buckets(current.rowKey);
        const index = laneBuckets.findIndex(candidate => candidate.first_day === bucket.first_day);

        if (index === -1) {
            return false;
        }

        resizeTo(side, index);

        return true;
    }

    /** Drag an end of the open range to the bucket at `index` of its row (read afresh: autoscroll may have added a year on the left). */
    function resizeTo(side: 'start' | 'end', index: number): void {
        const current = editor.value;

        if (current?.kind !== 'range') {
            return;
        }

        const range = resizePeriodGridRange(current.range, side, buckets(current.rowKey), index);

        if (range.first_day !== current.range.first_day || range.last_day !== current.range.last_day) {
            editor.value = { ...current, range };
        }
    }

    function handlePointerDown(side: 'start' | 'end', event: PointerEvent): void {
        const open = editor.value;
        const lane = (event.currentTarget as Element).closest('td');
        const el = viewport.value;

        if (event.button !== 0 || open?.kind !== 'range' || !lane || !el) {
            return;
        }

        event.preventDefault();
        event.stopPropagation();
        const rowKey = open.rowKey;
        let clientX = event.clientX;

        const resize = () => resizeTo(side, periodGridBucketAt(buckets(rowKey), laneX(lane, clientX)));
        // Near an edge of the lanes in view, scroll on while the handle is held.
        const autoscroll = () => {
            const rect = el.getBoundingClientRect();
            const delta = periodGridAutoscroll(clientX, rect.left + PERIOD_GRID_LABEL_WIDTH, rect.right);

            if (delta !== 0) {
                el.scrollLeft += delta;
                resize();
            }

            autoscrollFrame = requestAnimationFrame(autoscroll);
        };
        const end = () => {
            stopFollowing();
            suppressNextClick();
            refocusEditor();
        };

        follow(
            moveEvent => {
                clientX = moveEvent.clientX;
                resize();
            },
            end,
            end,
        );
        autoscrollFrame = requestAnimationFrame(autoscroll);
    }

    /** Follow the pointer on the document until the button is released, or the pointer is cancelled. */
    function follow(move: (event: PointerEvent) => void, up: () => void, cancel: () => void): void {
        stopFollowing();
        const page = viewport.value?.ownerDocument;
        if (!page) return;
        page.addEventListener('pointermove', move);
        page.addEventListener('pointerup', up);
        page.addEventListener('pointercancel', cancel);
        pointerCleanup = () => {
            page.removeEventListener('pointermove', move);
            page.removeEventListener('pointerup', up);
            page.removeEventListener('pointercancel', cancel);
        };
    }

    /** Stop following the pointer, and any autoscroll with it. */
    function stopFollowing(): void {
        pointerCleanup?.();
        pointerCleanup = null;
        cancelAnimationFrame(autoscrollFrame);
        autoscrollFrame = 0;
    }

    /** The key of the cell an event happened in, if any. */
    function cellKeyOf(target: EventTarget | null): string | null {
        return target instanceof Element ? (target.closest('[data-cell-key]')?.getAttribute('data-cell-key') ?? null) : null;
    }

    /**
     * Closing the editor hands the keyboard back to the cell it was opened from;
     * when an edit redrew that cell away, to the lane's first cell. The editor has
     * no trigger for the popover to return to.
     */
    function restoreFocus(): void {
        const from = origin;

        nextTick(() => {
            if (!from || !from.lane.isConnected) {
                return;
            }

            const cell = from.cellKey ? from.lane.querySelector(`[data-cell-key="${from.cellKey}"] [aria-label]`) : null;
            const target = cell ?? from.lane.querySelector('[data-cell-key] [aria-label]');

            if (target instanceof HTMLElement) {
                target.focus();
            }
        });
    }

    function suppressNextClick(): void {
        suppressClick = true;
        setTimeout(() => {
            suppressClick = false;
        });
    }

    /**
     * A shift-click, double-click or handle drag on a lane focuses the cell
     * under the pointer; give the keyboard back to the editor's input, so Enter
     * sets the value rather than opening the cell's own editor.
     */
    function refocusEditor(): void {
        nextTick(() => editorPanel.value?.querySelector<HTMLInputElement>('input')?.focus());
    }

    function commit(rowKey: string, edits: TimelineChange<V>[]): void {
        model.value = editPeriodGrid(rows.value, changes.value, rowKey, edits);
        editor.value = null;
    }

    /** Bring lane pixel `x` into view, a little in from the left — unless it already is. */
    function scrollTo(x: number): void {
        const left = periodGridRevealScroll(x, options.view.value.start, options.view.value.end);

        if (left !== null) {
            viewport.value?.scrollTo({ left, behavior: 'smooth' });
        }
    }

    function stepBy(direction: 1 | -1): void {
        const count = order.value.length;

        if (count === 0) {
            return;
        }

        const current = stepPosition.value ?? (direction > 0 ? -1 : 0);
        stepPosition.value = (current + direction + count) % count;
        editor.value = null;
        const change = step.value?.change;

        if (change) {
            scrollTo(periodGridRangeSpan(change, scale.value).x0);
        }
    }

    function copyLink(): unknown {
        return options.onCopyLink({
            changes: changes.value,
            copied: () => {
                copied.value = true;
                clearTimeout(copiedTimer);
                copiedTimer = setTimeout(() => {
                    copied.value = false;
                }, COPIED_FOR);
            },
        });
    }

    onScopeDispose(() => {
        stopFollowing();
        clearTimeout(copiedTimer);
    });

    return {
        enabled,
        canEdit,
        changes,
        editedRows,
        showing,
        editor,
        pointerTarget,
        pointerTargetElement,
        drag,
        step,
        copied,
        editorAnchor,
        stepAnchor,
        editorPanel,
        scale,
        viewport,
        row,
        savedRow,
        rowChanges,
        buckets,
        format: options.format,
        setText: text => {
            if (editor.value?.kind === 'range') {
                editor.value = { ...editor.value, text };
            }
        },
        setRange: range => {
            if (editor.value?.kind === 'range') {
                editor.value = { ...editor.value, range };
            }
        },
        setDraft: (index, text) => {
            const open = editor.value;

            if (open?.kind === 'parts') {
                editor.value = { ...open, drafts: open.drafts.map((draft, i) => (i === index ? { ...draft, text } : draft)) };
            }
        },
        close: () => {
            editor.value = null;
        },
        restoreFocus,
        commit,
        discard: () => {
            model.value = [];
            editor.value = null;
            showing.value = 'after';
        },
        stepBy,
        copyLink,
        scrollTo,
        lanePointerDown,
        laneClick,
        laneDoubleClick,
        laneKeydown,
        handlePointerDown,
        openBucket,
        openCell,
        moveHandle,
    };
}
