<script setup lang="ts" generic="V">
/**
 * PeriodGrid — canonical pattern: rows of values over time on one shared time
 * axis that scrolls sideways, and the editing of them. Domain-free: a row is a
 * key, a label, a recurrence and its periods; what the values mean is the
 * page's business.
 *
 * Each row is read at its own recurrence (`lib/timelineBuckets.ts`), one cell
 * per month, quarter or year:
 * - a bucket one period covers draws as part of a value bar; consecutive
 *   buckets of the same period draw as ONE PeriodValue bar, with an arrow where
 *   the value runs on past the grid's years;
 * - a bucket holding several values draws a dashed cell ("6.000 / 6.500", or
 *   "2 values" when they don't fit);
 * - an empty bucket between stored values draws a hatched "No value" cell —
 *   never a default value. Empty buckets before the first or after the last
 *   stored value draw nothing.
 *
 * The axis is TimelineAxis in calendar mode, 720px a year, years over months,
 * on the same month-uniform scale as the cells. It spans a year before the
 * earliest stored day through at least next year, and grows a year at a time
 * as the viewer scrolls towards either end. The grid opens on today's year;
 * the Today button scrolls today to the middle. Today is a dot on the axis
 * and a faint line across the rows.
 *
 * A value's label is centred in the part of its bar the viewer can see and
 * moves as the grid scrolls; a bar too narrow for the full value shows its
 * compact form (`formatValue(value, { compact: true })`), else nothing. Every
 * cell is a button with a hover card (on hover and on focus) that also serves
 * as its accessible name. The grid has one hover card, shown next to the cell
 * pointed at or focused (`usePeriodGridHoverCard`), rather than one per cell.
 *
 * Editing (unless `readonly`): clicking a bucket, dragging across buckets or
 * pressing Enter on a cell opens the value editor; a bucket holding several
 * values opens the several-values editor. Every edit becomes a change in
 * `v-model:changes`, always the minimal list against the saved `rows`, which
 * are never touched (`usePeriodGridEditing`, `periodGridEditing.ts`). Changed
 * spans are outlined, changed months dotted on the axis, and the changes bar
 * steps through them, compares Before / After, and hands Copy link and Review &
 * save to the page. `PeriodGridChangeList` lists the changes for a review step.
 *
 * Structure: a `<table>` — the header row is the row-heading cell and the axis,
 * each body row is a row-header label cell and a lane cell holding a list of
 * the row's cells. The label column is sticky, so it stays put while the axis
 * and lanes scroll under it.
 *
 * The changes badge of a changed row sits under its label by default; with
 * `rowBadge="beside"` it sits at the right end of the label's line instead,
 * for labels that already take two lines (an avatar, a name and a subtitle),
 * so a changed row keeps the same height.
 *
 * Props: rows, today, formatValue, parseValue, readonly, rowHeading, rowBadge.
 * Model: changes. Handlers: reviewAction, copyLinkAction (function props, see below).
 * Slots: #subject, #toolbar, #status, #row-label { row }, #value { row, value, period, text }.
 */
import type { PropType } from 'vue';
import { computed, provide, ref, watch } from 'vue';
import type { TimelinePeriod } from '@/stock-components/lib/timeline';
import { useDesignSystemLocale } from '@/stock-components/lib/locale';
import { createTimelineCalendarScale } from '@/stock-components/lib/timelineCalendarScale';
import { dayToUtcDate } from '@/stock-components/lib/timelineDays';
import { Badge } from '@/stock-components/primitives/Badge';
import { Button } from '@/stock-components/primitives/Button';
import { TimelineAxis } from '@/stock-components/primitives/TimelineAxis';
import { TooltipProvider } from '@/stock-components/ui/tooltip';
import { cn } from '@/stock-components/lib/cn';
import PeriodGridCell from './PeriodGridCell.vue';
import PeriodGridChangesBar from './PeriodGridChangesBar.vue';
import PeriodGridHoverCard from './PeriodGridHoverCard.vue';
import PeriodGridLaneList from './PeriodGridLaneList.vue';
import PeriodGridLaneMarks from './PeriodGridLaneMarks.vue';
import PeriodGridPartsEditor from './PeriodGridPartsEditor.vue';
import PeriodGridRangeEditor from './PeriodGridRangeEditor.vue';
import PeriodGridStepCard from './PeriodGridStepCard.vue';
import {
    periodGridActions,
    periodGridAxisCell,
    periodGridAxisMark,
    periodGridCanvas,
    periodGridCornerCell,
    periodGridLabelBeside,
    periodGridLabelBesideBadge,
    periodGridLabelCell,
    periodGridLabelCellChanged,
    periodGridLabelStack,
    periodGridLabelText,
    periodGridLaneCell,
    periodGridLaneEditable,
    periodGridLaneList,
    periodGridLineMonth,
    periodGridLineQuarter,
    periodGridLineYear,
    periodGridLines,
    periodGridRoot,
    periodGridSubject,
    periodGridTable,
    periodGridTodayLine,
    periodGridToolbar,
    periodGridToolbarSpacer,
    periodGridViewport,
} from './periodGrid.styles';
import {
    parsePeriodGridText,
    periodGridChangedMonths,
    periodGridChangeNote,
    type PeriodGridChange,
    type PeriodGridRange,
    type PeriodGridValueParser,
} from './periodGridEditing';
import {
    layoutPeriodGridRow,
    PERIOD_GRID_LABEL_WIDTH,
    PERIOD_GRID_YEAR_WIDTH,
    periodGridLines as computePeriodGridLines,
    periodGridYears,
    type PeriodGridCellLayout,
    type PeriodGridRow,
    type PeriodGridRowBadgePlacement,
} from './periodGridLayout';
import { formatPeriodGridValue, type PeriodGridHoverCard as HoverCard, type PeriodGridValueFormatter } from './periodGridText';
import { periodGridEditingKey, usePeriodGridEditing, type PeriodGridEditing } from './usePeriodGridEditing';
import { usePeriodGridHoverCard } from './usePeriodGridHoverCard';
import { periodGridViewKey, usePeriodGridScroll } from './usePeriodGridScroll';
import type { ComponentEnvironment } from '@/stock-components/lib/componentEnvironment';

import { useTranslate } from '@/stock-components/lib/translations.generated';

const props = defineProps({
    /** The environment this component is shown in (viewport, input, clock, locale): everything it would otherwise ask the browser. */
    componentEnvironment: {
        type: Object as PropType<ComponentEnvironment>,
        required: true,
    },
    /** The rows, top to bottom, with their saved periods. Edits never change them. */
    rows: {
        type: Array as PropType<PeriodGridRow<V>[]>,
        required: true,
    },
    /** Today, as an inclusive day (`YYYY-MM-DD`). Defaults to the viewer's today. */
    today: {
        type: String,
        default: undefined,
    },
    /**
     * Turns a value into text; `{ compact: true }` asks for a short form for a
     * narrow bar. Defaults to locale-formatted numbers ("8k" compact) and
     * `String(value)` for anything else. The full form also prefills the editor.
     */
    formatValue: {
        type: Function as PropType<PeriodGridValueFormatter<V>>,
        default: undefined,
    },
    /**
     * Turns the text typed into an editor into a value for a row, or says why it
     * isn't one. Defaults to the text as it is (fine for text rows).
     */
    parseValue: {
        type: Function as PropType<PeriodGridValueParser<V>>,
        default: parsePeriodGridText,
    },
    /** Shows the values only: a "Read-only" badge, and nothing to edit. */
    readonly: {
        type: Boolean,
        default: false,
    },
    /** Heading above the row labels (e.g. "Field", "People"); without one the column is named "Row" for screen readers. */
    rowHeading: {
        type: String,
        default: '',
    },
    /** Where a changed row's "N changes" badge sits: under the label, or beside it on the label's line. */
    rowBadge: {
        type: String as PropType<PeriodGridRowBadgePlacement>,
        default: 'below',
    },
});
const t = useTranslate(() => props.componentEnvironment);


/** The unsaved changes, always the minimal list. Uncontrolled when not bound. */
const changesModel = defineModel<PeriodGridChange<V>[]>('changes');

const emit = defineEmits<{
    review: [];
    copyLink: [payload: { changes: PeriodGridChange<V>[]; copied: () => void }];
}>();

defineSlots<{
    /** Who or what the grid is about — the toolbar cell above the row labels. */
    subject?(): unknown;
    /** The page's own controls (e.g. a Show archived switch), first in the toolbar. */
    toolbar?(): unknown;
    /** At the toolbar's right end while there are no unsaved changes (e.g. "Saved 3 changes"). */
    status?(): unknown;
    /** A row's label; defaults to `row.label`, else `row.key`. */
    'row-label'?(props: { row: PeriodGridRow<V> }): unknown;
    /** Replaces a value bar's label; `text` is what fits the bar ('' when nothing does). */
    value?(props: { row: PeriodGridRow<V>; value: V; period: TimelinePeriod<V>; text: string }): unknown;
}>();

// The cells as a person reads them: one entry per cell, under its row, named as its hover card names it.

const locale = useDesignSystemLocale();
const viewport = ref<HTMLElement | null>(null);

const todayDay = computed(() => props.today ?? localToday());
const todayX = computed(() => scale.value.x(dayToUtcDate(todayDay.value)));
const todayYearX = computed(() => scale.value.x(dayToUtcDate(`${todayDay.value.slice(0, 4)}-01-01`)));

const { view, extraPast, extraFuture, handleScroll, scrollToToday } = usePeriodGridScroll(viewport, todayX, todayYearX);

provide(periodGridViewKey, view);

const hoverCard = usePeriodGridHoverCard();

const format: PeriodGridValueFormatter<V> = (value, options) =>
    props.formatValue ? props.formatValue(value, options) : formatPeriodGridValue(value, options.compact, locale);
const formatFull = (value: V) => format(value, { compact: false });

const editing: PeriodGridEditing<V> = usePeriodGridEditing<V>({
    rows: computed(() => props.rows),
    model: changesModel,
    enabled: computed(() => !props.readonly),
    firstYear: computed((): number => years.value.firstYear),
    lastYear: computed((): number => years.value.lastYear),
    scale: computed(() => scale.value),
    viewport,
    view,
    format: formatFull,
    onCopyLink: payload => emit('copyLink', payload),
});

provide(periodGridEditingKey, editing as PeriodGridEditing<unknown>);

/** The rows as drawn: the saved values under Before, the edited ones otherwise. */
const shownRows = computed(() => (editing.showing.value === 'before' ? props.rows : editing.editedRows.value));

const years = computed<ReturnType<typeof periodGridYears>>(() =>
    periodGridYears([...props.rows, ...editing.editedRows.value], todayDay.value, extraPast.value, extraFuture.value),
);
const scale = computed(() => createTimelineCalendarScale(years.value.firstYear, years.value.lastYear, PERIOD_GRID_YEAR_WIDTH));
const lines = computed(() => computePeriodGridLines(years.value.firstYear, years.value.lastYear, PERIOD_GRID_YEAR_WIDTH));

// A row's cells are laid out again only when the row or the years change, so
// an edit to one row leaves the other rows' cells as they were.
const layouts = new WeakMap<PeriodGridRow<V>, { years: string; cells: PeriodGridCellLayout<V>[] }>();
const cellRows = new WeakMap<PeriodGridCellLayout<V>, PeriodGridRow<V>>();

const lanes = computed(() => {
    const { firstYear, lastYear } = years.value;
    const key = `${firstYear}|${lastYear}`;

    return shownRows.value.map(row => {
        let layout = layouts.get(row);

        if (layout?.years !== key) {
            layout = { years: key, cells: layoutPeriodGridRow(row, firstYear, lastYear, scale.value) };
            layouts.set(row, layout);
            layout.cells.forEach(cell => cellRows.set(cell, row));
        }

        return { row, cells: layout.cells, changeCount: editing.rowChanges(row.key).length };
    });
});

const canvasWidth = computed(() => PERIOD_GRID_LABEL_WIDTH + scale.value.width);

const axisMarks = computed(() =>
    editing.enabled.value ? periodGridChangedMonths(editing.changes.value, years.value.firstYear, years.value.lastYear, PERIOD_GRID_YEAR_WIDTH) : [],
);

/** Only the editor's kind decides what the grid renders, so typing into it doesn't redraw the grid. */
const editorKind = computed(() => editing.editor.value?.kind ?? null);

// An open editor sits where the hover card would; the card gives way.
watch(editorKind, kind => {
    if (kind !== null) {
        hoverCard.close();
    }
});

const hasChanges = computed(() => editing.changes.value.length > 0);

const lineClass = { year: periodGridLineYear, quarter: periodGridLineQuarter, month: periodGridLineMonth };

/** Pixels of one bucket of a recurrence. */
const BUCKET_WIDTH = { monthly: PERIOD_GRID_YEAR_WIDTH / 12, quarterly: PERIOD_GRID_YEAR_WIDTH / 4, yearly: PERIOD_GRID_YEAR_WIDTH };

/** The viewer's today, as an inclusive day in their own timezone. */
function localToday(): string {
    const now = props.componentEnvironment.now;

    return [now.getFullYear(), now.getMonth() + 1, now.getDate()].map(n => String(n).padStart(2, '0')).join('-');
}

/** The days a cell covers. */
function cellSpan(cell: PeriodGridCellLayout<V>): PeriodGridRange {
    switch (cell.kind) {
        case 'value':
            return cell.period;
        case 'several':
            return cell.bucket;
        case 'empty':
            return cell;
    }
}

/** The lines editing adds to a cell's hover card, worked out only when the card opens. */
function cardExtras(cell: PeriodGridCellLayout<V>) {
    const row = cellRows.get(cell);

    if (!row || !editing.enabled.value) {
        return null;
    }

    const saved = editing.savedRow(row.key);
    const edited = editing.row(row.key);
    const own = editing.rowChanges(row.key);
    const change =
        saved && edited && own.length > 0
            ? periodGridChangeNote(saved.periods, edited.periods, own, cellSpan(cell), editing.showing.value, formatFull)
            : null;
    const hint =
        editing.canEdit.value && cell.kind === 'value' && cell.width > BUCKET_WIDTH[row.recurrence]
            ? 'Double-click to select the whole period'
            : null;

    return change || hint ? { change, hint } : null;
}

function pointCell(target: HTMLElement, card: HoverCard, cell: PeriodGridCellLayout<V>): void {
    // While an editor is open the pointer is busy picking buckets; cards would cover it.
    if (editorKind.value === null) {
        hoverCard.point(target, card, cardExtras(cell));
    }
}

function focusCell(target: HTMLElement, card: HoverCard, cell: PeriodGridCellLayout<V>): void {
    hoverCard.focus(target, card, cardExtras(cell));
}
</script>

<template>
    <section :class="periodGridRoot" :aria-label="t('stock-period-grid-values-over-time')" data-testid="period-grid">
        <div :class="periodGridToolbar">
            <div :class="periodGridSubject">
                <slot name="subject" />
            </div>
            <div :class="periodGridActions">
                <slot name="toolbar" />
                <Button variant="outline" size="sm" @click="scrollToToday"> {{ t('stock-period-grid-today') }} </Button>
                <Badge v-if="readonly" intent="neutral"> {{ t('stock-period-grid-read-only') }} </Badge>
                <span :class="periodGridToolbarSpacer" />
                <PeriodGridChangesBar v-if="!readonly && hasChanges" @review="emit('review')" />
                <slot v-else name="status" />
            </div>
        </div>

        <TooltipProvider :delayDuration="150">
            <div ref="viewport" :class="periodGridViewport" data-testid="period-grid--viewport" @scroll="handleScroll">
                <div :class="periodGridCanvas" :style="{ width: `${canvasWidth}px` }">
                    <!-- Lines across the rows, behind the cells. -->
                    <div :class="periodGridLines" :style="{ left: `${PERIOD_GRID_LABEL_WIDTH}px`, width: `${scale.width}px` }" aria-hidden="true">
                        <div v-for="line in lines" :key="line.key" :class="lineClass[line.kind]" :style="{ left: `${line.x}px` }" />
                    </div>

                    <table :class="periodGridTable" :style="{ width: `${canvasWidth}px` }">
                        <colgroup>
                            <col :style="{ width: `${PERIOD_GRID_LABEL_WIDTH}px` }" />
                            <col :style="{ width: `${scale.width}px` }" />
                        </colgroup>
                        <thead>
                            <tr>
                                <th scope="col" :class="periodGridCornerCell">
                                    <template v-if="rowHeading">
                                        {{ rowHeading }}
                                    </template>
                                    <span v-else class="sr-only">{{ t('stock-period-grid-row') }}</span>
                                </th>
                                <th scope="col" :class="periodGridAxisCell" :aria-label="t('stock-period-grid-timeline')">
                                    <span class="sr-only">{{ t('stock-period-grid-timeline') }}</span>
                                    <TimelineAxis
                                        :start="scale.start"
                                        :end="scale.end"
                                        :yearWidth="PERIOD_GRID_YEAR_WIDTH"
                                        :today="todayDay"
                                        aria-hidden="true"
                                    />
                                </th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr v-for="lane in lanes" :key="lane.row.key" :data-testid="`period-grid--row-${lane.row.key}`">
                                <th scope="row" :class="cn(periodGridLabelCell, lane.changeCount > 0 && periodGridLabelCellChanged)">
                                    <div :class="rowBadge === 'beside' ? periodGridLabelBeside : periodGridLabelStack">
                                        <slot name="row-label" :row="lane.row">
                                            <span :class="periodGridLabelText">{{ lane.row.label ?? lane.row.key }}</span>
                                        </slot>
                                        <Badge
                                            v-if="!readonly && lane.changeCount > 0"
                                            intent="warning"
                                            :class="rowBadge === 'beside' ? periodGridLabelBesideBadge : undefined"
                                        >
                                            {{ t('stock-period-grid-changes', { count: lane.changeCount }) }}
                                        </Badge>
                                    </div>
                                </th>
                                <td
                                    :class="[periodGridLaneCell, editing.canEdit.value && periodGridLaneEditable]"
                                    @pointerdown="editing.lanePointerDown(lane.row, $event)"
                                    @click="editing.laneClick(lane.row, $event)"
                                    @dblclick="editing.laneDoubleClick(lane.row, $event)"
                                    @keydown="editing.laneKeydown(lane.row, lane.cells, $event)"
                                >
                                    <PeriodGridLaneList :class="periodGridLaneList" :rowKey="lane.row.key" :label="lane.row.label ?? lane.row.key">
                                        <PeriodGridCell
                                            :componentEnvironment="componentEnvironment"
                                            v-for="cell in lane.cells"
                                            :key="cell.key"
                                            :cell="cell"
                                            :formatValue="format"
                                            @point="pointCell"
                                            @focus="focusCell"
                                            @leave="hoverCard.leave"
                                            @press="hoverCard.press"
                                            @open="editing.openCell(lane.row.key, cell)"
                                        >
                                            <template v-if="$slots.value" #value="slotProps">
                                                <slot name="value" v-bind="slotProps" :row="lane.row" />
                                            </template>
                                        </PeriodGridCell>
                                    </PeriodGridLaneList>
                                    <PeriodGridLaneMarks v-if="!readonly" :rowKey="lane.row.key" />
                                </td>
                            </tr>
                        </tbody>
                    </table>

                    <!-- Changed months, a dot under the axis each. -->
                    <div
                        v-for="mark in axisMarks"
                        :key="mark.key"
                        :class="periodGridAxisMark"
                        :style="{ left: `${PERIOD_GRID_LABEL_WIDTH + mark.x}px` }"
                        aria-hidden="true"
                    />

                    <PeriodGridHoverCard :componentEnvironment="componentEnvironment" :state="hoverCard" />
                    <PeriodGridStepCard :componentEnvironment="componentEnvironment" v-if="!readonly" />

                    <!-- Today across the rows: above the cells, under the sticky labels. -->
                    <div
                        v-if="todayX >= 0 && todayX < scale.width"
                        :class="periodGridTodayLine"
                        :style="{ left: `${PERIOD_GRID_LABEL_WIDTH + todayX}px` }"
                        aria-hidden="true"
                    />
                </div>
            </div>
        </TooltipProvider>

        <PeriodGridRangeEditor :componentEnvironment="componentEnvironment" v-if="editorKind === 'range'" :parseValue="parseValue" />
        <PeriodGridPartsEditor :componentEnvironment="componentEnvironment" v-else-if="editorKind === 'parts'" :parseValue="parseValue" />
    </section>
</template>
