import { fireEvent, render, screen, waitFor, within } from '@testing-library/vue';
import { defineComponent, h, nextTick, ref } from 'vue';
import type { Component } from 'vue';
import { createTimelineCalendarScale } from '@/stock-components/lib/timelineCalendarScale';
import PeriodGrid from './PeriodGrid.vue';
import {
    periodGridBuckets,
    periodGridEditedPeriods,
    periodGridRowChanges,
    type PeriodGridChange,
    type PeriodGridValueParser,
} from './periodGridEditing';
import { PERIOD_GRID_YEAR_WIDTH, periodGridYears, type PeriodGridRow } from './periodGridLayout';
import type { PeriodGridValueFormatter } from './periodGridText';
import { createComponentEnvironment } from '@/stock-components/testing/componentEnvironment';

/**
 * Test harness for the PeriodGrid pattern (page-object analogue).
 *
 * Queries go by role and accessible name: rows are table rows headed by their
 * label, a row's cells are the buttons in its list, each named by its hover
 * card. happy-dom measures nothing (the viewport is 0px wide), so the label's
 * placement in the visible part of a bar is asserted in the pure tests
 * (`periodGridText.test.ts`); here the view is unmeasured and labels sit in the
 * middle of their cells, unless `viewportWidth` gives the viewport a width.
 *
 * Editing gestures point at buckets by key ('2026-03', '2026-Q3', '2026'): with
 * nothing measured a lane starts at x = 0, so the harness puts the pointer in
 * the middle of the bucket on the grid's own scale. The editors are teleported
 * popovers, so they are queried on `screen`.
 */

type GridValue = number | string;

interface PeriodGridHarnessProps {
    rows: PeriodGridRow<GridValue>[];
    today?: string;
    formatValue?: PeriodGridValueFormatter<GridValue>;
    parseValue?: PeriodGridValueParser<GridValue>;
    readonly?: boolean;
    rowHeading?: string;
    agent?: 'on' | 'off';
    /** Bound as `v-model:changes`; the harness keeps the model and reads it back. */
    changes?: PeriodGridChange<GridValue>[];
    /** Width the viewport reports when the grid measures it on mount (happy-dom reports 0). */
    viewportWidth?: number;
}

interface PeriodGridHarness {
    /** The row labels, top to bottom. */
    rowLabels(): string[];
    /** Accessible names of a row's cells, left to right. */
    cellNames(rowLabel: string): string[];
    /** Visible text of a row's cells, left to right. */
    cellTexts(rowLabel: string): string[];
    /** Focus the cell whose accessible name starts with `name` and read its hover card. */
    hoverCard(rowLabel: string, name: string): Promise<string[]>;
    /** Whether the read-only badge shows. */
    hasReadOnlyBadge(): boolean;
    /** Press the Today button. */
    clickToday(): Promise<void>;
    /** The column headers' accessible names. */
    columnHeaders(): string[];
    /** Whether the viewport is scrolled to the start of the grid. */
    isAtStart(): boolean;
    /** Scroll the viewport back to the start of the grid. */
    scrollToStart(): Promise<void>;
    /** Scroll the viewport by `dx`. */
    scrollBy(dx: number): Promise<void>;
    /** Wait until the viewport has left the start of the grid. */
    waitUntilScrolledFromStart(): Promise<void>;

    /** The changes as the page holds them (`v-model:changes`). */
    changes(): PeriodGridChange<GridValue>[];
    /** Replace the page's changes, as a page does from a link or after removing one. */
    setChanges(changes: PeriodGridChange<GridValue>[]): Promise<void>;
    /** Click a bucket of a row (`shift` extends an open editor). */
    clickBucket(rowLabel: string, bucketKey: string, options?: { shift?: boolean }): Promise<void>;
    /** Drag across a row from one bucket to another. */
    dragAcross(rowLabel: string, fromKey: string, toKey: string): Promise<void>;
    /** Double-click a bucket (two clicks, then the double-click). */
    doubleClickBucket(rowLabel: string, bucketKey: string): Promise<void>;
    /** Press a key on the cell whose accessible name starts with `name`. */
    pressOnCell(rowLabel: string, name: string, key: string): Promise<void>;
    /** Drag the start or end handle of the open editor's range to a bucket. */
    dragHandle(rowLabel: string, side: 'start' | 'end', toKey: string): Promise<void>;
    /** Press a handle and keep it held; move it with `moveHandle`, let go with `releaseHandle`. */
    pressHandle(side: 'start' | 'end'): Promise<void>;
    /** Move the held handle over a bucket. */
    moveHandle(rowLabel: string, toKey: string): Promise<void>;
    releaseHandle(): Promise<void>;
    /** Cancel the pointer (a touch the browser took over). */
    cancelPointer(): Promise<void>;
    /** Press on a bucket and move to another, without letting go. */
    startDrag(rowLabel: string, fromKey: string, toKey: string): Promise<void>;
    /** Whether a drag is drawing its covered buckets. */
    isDragging(): boolean;
    /** Replace the rows, as a page does when its data reloads. */
    setRows(rows: PeriodGridRow<GridValue>[]): Promise<void>;
    /** The accessible name of the focused element. */
    focusedName(): string | null;
    /** Whether the open editor's range has handles. */
    hasHandles(): boolean;

    /** The open editor, or null. */
    editor(): HTMLElement | null;
    /** Wait for an editor to open. */
    findEditor(): Promise<HTMLElement>;
    /** The open editor's title, "Was …" line and other plain text lines. */
    editorTexts(): string[];
    /** The value input's text. */
    valueText(): string;
    typeValue(text: string): Promise<void>;
    pressEnterInValue(): Promise<void>;
    isSetValueEnabled(): boolean;
    setValue(): Promise<void>;
    hasClear(): boolean;
    clear(): Promise<void>;
    /** The open editor's From / Until selection, as the selects show it. */
    fromValue(): string;
    untilValue(): string;
    closeEditor(): Promise<void>;
    pressEscape(): Promise<void>;
    hasBackButton(): boolean;
    /** The several-values editor: each part's label and text. */
    parts(): { label: string; text: string }[];
    typePart(label: string, text: string): Promise<void>;
    isApplyEnabled(): boolean;
    apply(): Promise<void>;
    /** The "Whole month" buttons' values. */
    wholeValues(): string[];
    makeWhole(value: string): Promise<void>;

    /** Whether the changes bar shows. */
    hasChangesBar(): boolean;
    /** The changes bar's badge ("3 changes", "Change 1 of 3"). */
    changesBadge(): string;
    /** A row's "N changes" badge, or null. */
    rowBadge(rowLabel: string): string | null;
    next(): Promise<void>;
    previous(): Promise<void>;
    /** The step card's lines, once it shows. */
    stepCard(): Promise<string[]>;
    show(view: 'Before' | 'After'): Promise<void>;
    shown(): string;
    copyLink(): Promise<void>;
    copyLabel(): string;
    discard(): Promise<void>;
    reviewAndSave(): Promise<void>;
    /** How often Review & save reached the page. */
    reviewCount(): number;
    /** The Copy link requests that reached the page, each with its `copied` callback. */
    copyRequests(): { changes: PeriodGridChange<GridValue>[]; copied: () => void }[];
    /** The page's status slot text. */
    statusText(): string | null;
}

export function renderPeriodGrid({ viewportWidth, changes: initial, ...props }: PeriodGridHarnessProps): PeriodGridHarness {
    const measure = Element.prototype.getBoundingClientRect;

    if (viewportWidth !== undefined) {
        Element.prototype.getBoundingClientRect = function (this: Element) {
            const rect = measure.call(this);

            return this.getAttribute('data-testid') === 'period-grid--viewport' ? ({ ...rect.toJSON(), width: viewportWidth } as DOMRect) : rect;
        };
    }

    const model = ref<PeriodGridChange<GridValue>[] | undefined>(initial);
    const rows = ref(props.rows);
    const reviews = ref(0);
    const copies: { changes: PeriodGridChange<GridValue>[]; copied: () => void }[] = [];

    let utils: ReturnType<typeof render>;

    try {
        utils = render(
            defineComponent({
                setup: () => () =>
                    h(
                        PeriodGrid as Component,
                        {
                            ...props,
                            agent: props.agent ?? 'off',
                            componentEnvironment: createComponentEnvironment(),
                            rows: rows.value,
                            changes: model.value,
                            'onUpdate:changes': (next: PeriodGridChange<GridValue>[]) => {
                                model.value = next;
                            },
                            onReview: () => reviews.value++,
                            onCopyLink: (payload: { changes: PeriodGridChange<GridValue>[]; copied: () => void }) => copies.push(payload),
                        },
                        { subject: () => 'Mette Larsen', status: () => h('span', 'All saved') },
                    ),
            }),
        );
    } finally {
        Element.prototype.getBoundingClientRect = measure;
    }

    const scope = () => within(utils.container as HTMLElement);
    const viewport = () => scope().getByTestId('period-grid--viewport');
    const cells = (rowLabel: string) => within(scope().getByRole('list', { name: rowLabel })).queryAllByRole('button');
    const cellNamed = (rowLabel: string, name: string) => {
        const cell = cells(rowLabel).find(c => (c.getAttribute('aria-label') ?? '').startsWith(name));

        if (!cell) {
            throw new Error(`No cell named "${name}…" in row "${rowLabel}"`);
        }

        return cell;
    };
    const rowOf = (rowLabel: string) => {
        const found = rows.value.find(candidate => (candidate.label ?? candidate.key) === rowLabel);

        if (!found) {
            throw new Error(`No row labelled "${rowLabel}"`);
        }

        return found;
    };
    const lane = (rowLabel: string) => scope().getByRole('list', { name: rowLabel }).closest('td') as HTMLElement;

    /** Where the grid starts: the years it spans with the changes so far. */
    const firstYear = () => {
        const edited = rows.value.map(row => ({
            ...row,
            periods: periodGridEditedPeriods(row.periods, periodGridRowChanges(model.value ?? [], row.key)),
        }));

        return periodGridYears([...rows.value, ...edited], props.today ?? '2026-01-01').firstYear;
    };

    /** The lane x in the middle of a row's bucket. */
    const xOf = (rowLabel: string, bucketKey: string) => {
        const row = rowOf(rowLabel);
        const year = Number(bucketKey.slice(0, 4));
        const first = firstYear();
        const scale = createTimelineCalendarScale(first, Math.max(first, year), PERIOD_GRID_YEAR_WIDTH);
        const bucket = periodGridBuckets(row.recurrence, first, Math.max(first, year), scale).find(b => b.key === bucketKey);

        if (!bucket) {
            throw new Error(`No bucket "${bucketKey}" in row "${rowLabel}"`);
        }

        return (bucket.x0 + bucket.x1) / 2;
    };

    const editorEl = () => screen.queryByTestId('period-grid--editor');
    const inEditor = () => {
        const el = editorEl();

        if (!el) {
            throw new Error('No editor is open');
        }

        return within(el);
    };
    const bar = () => scope().queryByRole('group', { name: 'Unsaved changes' });
    const button = (name: string | RegExp) => scope().getByRole('button', { name });

    return {
        rowLabels: () =>
            scope()
                .getAllByRole('rowheader')
                .map(cell => cell.textContent?.trim() ?? ''),
        cellNames: rowLabel => cells(rowLabel).map(cell => cell.getAttribute('aria-label') ?? ''),
        cellTexts: rowLabel => cells(rowLabel).map(cell => cell.textContent?.trim() ?? ''),
        hoverCard: async (rowLabel, name) => {
            await fireEvent.focus(cellNamed(rowLabel, name));
            // The card is teleported to the body; its title and lines are paragraphs.
            const card = await waitFor(() => {
                const content = document.body.querySelector('[data-slot="tooltip-content"]');

                if (!content) {
                    throw new Error('The hover card did not open');
                }

                return content;
            });

            return Array.from(card.querySelectorAll('p')).map(line => line.textContent?.trim() ?? '');
        },
        hasReadOnlyBadge: () => scope().queryByText('Read-only') !== null,
        clickToday: async () => {
            await fireEvent.click(button('Today'));
        },
        columnHeaders: () =>
            scope()
                .getAllByRole('columnheader')
                .map(cell => cell.getAttribute('aria-label') ?? cell.textContent?.trim() ?? ''),
        isAtStart: () => viewport().scrollLeft === 0,
        scrollToStart: async () => {
            viewport().scrollLeft = 0;
            await fireEvent.scroll(viewport());
        },
        scrollBy: async dx => {
            viewport().scrollLeft += dx;
            await fireEvent.scroll(viewport());
        },
        waitUntilScrolledFromStart: async () => {
            await waitFor(() => {
                if (viewport().scrollLeft === 0) {
                    throw new Error('The viewport is still at the start of the grid');
                }
            });
        },

        changes: () => model.value ?? [],
        setChanges: async next => {
            model.value = next;
            await nextTick();
            await nextTick();
        },
        clickBucket: async (rowLabel, bucketKey, options = {}) => {
            const x = xOf(rowLabel, bucketKey);
            await fireEvent.pointerDown(lane(rowLabel), { clientX: x, button: 0, shiftKey: options.shift ?? false });
            await fireEvent.pointerUp(document, { clientX: x });
            await fireEvent.click(lane(rowLabel), { clientX: x, shiftKey: options.shift ?? false });
        },
        dragAcross: async (rowLabel, fromKey, toKey) => {
            const from = xOf(rowLabel, fromKey);
            const to = xOf(rowLabel, toKey);
            await fireEvent.pointerDown(lane(rowLabel), { clientX: from, button: 0 });
            await fireEvent.pointerMove(document, { clientX: (from + to) / 2 });
            await fireEvent.pointerMove(document, { clientX: to });
            await fireEvent.pointerUp(document, { clientX: to });
            // The browser's click after the drag lands on the lane; the grid ignores it.
            await fireEvent.click(lane(rowLabel), { clientX: to });
        },
        doubleClickBucket: async (rowLabel, bucketKey) => {
            const x = xOf(rowLabel, bucketKey);
            await fireEvent.click(lane(rowLabel), { clientX: x });
            await fireEvent.click(lane(rowLabel), { clientX: x });
            await fireEvent.dblClick(lane(rowLabel), { clientX: x });
        },
        pressOnCell: async (rowLabel, name, key) => {
            await fireEvent.keyDown(cellNamed(rowLabel, name), { key });
        },
        dragHandle: async (rowLabel, side, toKey) => {
            const handle = scope().getByRole('button', { name: side === 'start' ? 'Drag to change the start' : 'Drag to change the end' });
            const to = xOf(rowLabel, toKey);
            await fireEvent.pointerDown(handle, { clientX: to, button: 0 });
            await fireEvent.pointerMove(document, { clientX: to });
            await fireEvent.pointerUp(document, { clientX: to });
        },
        pressHandle: async side => {
            const handle = scope().getByRole('button', { name: side === 'start' ? 'Drag to change the start' : 'Drag to change the end' });
            await fireEvent.pointerDown(handle, { clientX: 0, button: 0 });
        },
        moveHandle: async (rowLabel, toKey) => {
            await fireEvent.pointerMove(document, { clientX: xOf(rowLabel, toKey) });
        },
        releaseHandle: async () => {
            await fireEvent.pointerUp(document);
        },
        cancelPointer: async () => {
            await fireEvent(document, new Event('pointercancel'));
        },
        startDrag: async (rowLabel, fromKey, toKey) => {
            await fireEvent.pointerDown(lane(rowLabel), { clientX: xOf(rowLabel, fromKey), button: 0 });
            await fireEvent.pointerMove(document, { clientX: xOf(rowLabel, toKey) });
        },
        isDragging: () => !!scope().queryByTestId('period-grid--selection') && editorEl() === null,
        setRows: async next => {
            rows.value = next;
            await nextTick();
        },
        focusedName: () => document.activeElement?.getAttribute('aria-label') ?? null,
        hasHandles: () => scope().queryByRole('button', { name: 'Drag to change the start' }) !== null,

        editor: editorEl,
        findEditor: () => screen.findByTestId('period-grid--editor'),
        editorTexts: () =>
            Array.from(editorEl()?.querySelectorAll('span, p') ?? [])
                .filter(el => el.children.length === 0 && !el.closest('button') && !el.closest('label'))
                .map(el => el.textContent?.trim() ?? '')
                .filter(Boolean),
        valueText: () => (inEditor().getByRole('textbox', { name: 'Value' }) as HTMLInputElement).value,
        typeValue: async text => {
            await fireEvent.update(inEditor().getByRole('textbox', { name: 'Value' }), text);
        },
        pressEnterInValue: async () => {
            await fireEvent.keyDown(inEditor().getByRole('textbox', { name: 'Value' }), { key: 'Enter' });
        },
        isSetValueEnabled: () => !(inEditor().getByRole('button', { name: 'Set value' }) as HTMLButtonElement).disabled,
        setValue: async () => {
            await fireEvent.click(inEditor().getByRole('button', { name: 'Set value' }));
        },
        hasClear: () => inEditor().queryByRole('button', { name: 'Clear' }) !== null,
        clear: async () => {
            await fireEvent.click(inEditor().getByRole('button', { name: 'Clear' }));
        },
        fromValue: () => inEditor().getByLabelText('From').textContent?.trim() ?? '',
        untilValue: () => inEditor().getByLabelText('Until').textContent?.trim() ?? '',
        closeEditor: async () => {
            await fireEvent.click(inEditor().getByRole('button', { name: 'Close' }));
        },
        pressEscape: async () => {
            await fireEvent.keyDown(document.activeElement ?? document.body, { key: 'Escape' });
        },
        hasBackButton: () => inEditor().queryByRole('button', { name: /^Back to / }) !== null,
        parts: () =>
            inEditor()
                .getAllByRole('listitem')
                .map(item => ({
                    label: item.querySelector('label')?.textContent?.trim() ?? '',
                    text: (item.querySelector('input') as HTMLInputElement).value,
                })),
        typePart: async (label, text) => {
            await fireEvent.update(inEditor().getByLabelText(label), text);
        },
        isApplyEnabled: () => !(inEditor().getByRole('button', { name: 'Apply' }) as HTMLButtonElement).disabled,
        apply: async () => {
            await fireEvent.click(inEditor().getByRole('button', { name: 'Apply' }));
        },
        wholeValues: () =>
            inEditor()
                .queryAllByRole('button', { name: /^Whole / })
                .map(b => b.textContent?.trim() ?? ''),
        makeWhole: async value => {
            await fireEvent.click(inEditor().getByRole('button', { name: new RegExp(`^Whole \\w+: ${value}$`) }));
        },

        hasChangesBar: () => bar() !== null,
        changesBadge: () => {
            const group = bar();

            if (!group) {
                throw new Error('The changes bar is not showing');
            }

            return (
                within(group)
                    .getByText(/change/i)
                    .textContent?.trim() ?? ''
            );
        },
        rowBadge: rowLabel => {
            const header = scope()
                .getAllByRole('rowheader')
                .find(cell => cell.textContent?.includes(rowLabel));
            const badge = header ? within(header).queryByText(/\d+ changes?$/) : null;

            return badge?.textContent?.trim() ?? null;
        },
        next: async () => {
            await fireEvent.click(button('Next change'));
        },
        previous: async () => {
            await fireEvent.click(button('Previous change'));
        },
        stepCard: async () => {
            const card = await waitFor(() => {
                const content = document.body.querySelector('[data-slot="tooltip-content"]');

                if (!content) {
                    throw new Error('The step card did not open');
                }

                return content;
            });

            // A line of several pieces ("6.000", "→", "becomes", "9.000") reads with spaces between them.
            return Array.from(card.querySelectorAll('p')).map(line =>
                Array.from(line.childNodes)
                    .map(piece => piece.textContent?.trim() ?? '')
                    .filter(Boolean)
                    .join(' '),
            );
        },
        show: async view => {
            await fireEvent.click(scope().getByRole('radio', { name: view }));
        },
        shown: () =>
            scope()
                .getAllByRole('radio')
                .find(radio => radio.getAttribute('aria-checked') === 'true')
                ?.textContent?.trim() ?? '',
        copyLink: async () => {
            await fireEvent.click(button(/^(Copy link|Link copied)$/));
        },
        copyLabel: () =>
            scope()
                .getByRole('button', { name: /^(Copy link|Link copied)$/ })
                .textContent?.trim() ?? '',
        discard: async () => {
            await fireEvent.click(button('Discard'));
        },
        reviewAndSave: async () => {
            await fireEvent.click(button('Review & save'));
        },
        reviewCount: () => reviews.value,
        copyRequests: () => copies,
        statusText: () => scope().queryByText('All saved')?.textContent?.trim() ?? null,
    };
}
