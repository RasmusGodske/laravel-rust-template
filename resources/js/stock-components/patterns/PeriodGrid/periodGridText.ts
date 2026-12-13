/**
 * The words PeriodGrid shows: formatted values, the text that fits a cell, and
 * the hover card for each kind of cell. Pure, so tests assert the copy without
 * a DOM.
 *
 */
import type { TimelineBucket, TimelineBucketPart } from '../../lib/timeline';
import { periodGridLabelCenter, visibleCellPart, type PeriodGridCellLayout } from './periodGridLayout';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/**
 * Estimated width of one character of cell text (12px, medium). Labels are
 * fitted by this estimate rather than by measuring, so layout stays pure and
 * the Vue and React renders agree.
 */
const PERIOD_GRID_CHAR_WIDTH = 6.6;

/**
 * How a page turns a value into text. `compact` asks for a short form (e.g.
 * "8k") for a cell too narrow for the full one; a formatter without a short
 * form can ignore it.
 *
 * @public
 */
export type PeriodGridValueFormatter<V> = (value: V, options: { compact: boolean }) => string;

/**
 * The grid's default formatting: numbers in `locale` (thousands separators, up
 * to four decimals; "8k" when compact and at least a thousand), anything else
 * as `String(value)`.
 *
 * @public
 */
export function formatPeriodGridValue(value: unknown, compact: boolean, locale: string): string {
    if (typeof value !== 'number') {
        return String(value);
    }

    if (compact && Math.abs(value) >= 1000) {
        return `${numberFormat(locale, 1).format(value / 1000)}k`;
    }

    return numberFormat(locale, 4).format(value);
}

/** Number formats built so far, by locale and fraction digits — building one is costly, using one is not. */
const numberFormats = new Map<string, Intl.NumberFormat>();

function numberFormat(locale: string, maximumFractionDigits: number): Intl.NumberFormat {
    const key = `${locale}|${maximumFractionDigits}`;
    let format = numberFormats.get(key);

    if (format === undefined) {
        format = new Intl.NumberFormat(locale, { maximumFractionDigits });
        numberFormats.set(key, format);
    }

    return format;
}

/**
 * The text that fits a cell `width` pixels wide: the full value, else its
 * compact form, else (text values only) the start of it with an ellipsis, else
 * nothing.
 *
 * @public
 */
export function fitPeriodGridText(full: string, compact: string, truncatable: boolean, width: number): string {
    if (full.length * PERIOD_GRID_CHAR_WIDTH + 18 <= width) {
        return full;
    }

    if (compact.length * PERIOD_GRID_CHAR_WIDTH + 10 <= width) {
        return compact;
    }

    if (truncatable && width > 26) {
        return `${full.slice(0, Math.max(1, Math.floor((width - 16) / PERIOD_GRID_CHAR_WIDTH)))}…`;
    }

    return '';
}

/** Estimated pixel width of a label, with room for its padding. */
function periodGridTextWidth(text: string): number {
    return text.length * PERIOD_GRID_CHAR_WIDTH + 16;
}

/**
 * The text in a cell holding several values: the values side by side when they
 * fit ("6.000 / 6.500", a gap as "–"), else how many there are ("2 values").
 *
 * @public
 */
export function severalValuesText<V>(parts: readonly TimelineBucketPart<V>[], format: (value: V) => string, width: number): string {
    const full = parts.map(part => (part.value === null ? '–' : format(part.value))).join(' / ');

    return full.length * PERIOD_GRID_CHAR_WIDTH + 12 <= width ? full : `${parts.length} values`;
}

/** The text in an empty cell: "No value", or a dash when the cell is too narrow for it. */
function noValueText(width: number): string {
    return width >= 66 ? 'No value' : '–';
}

/**
 * A cell's label in the current view: the `text` that fits it, centred at
 * `labelX` (pixels from the cell's left edge).
 *
 * A value's label follows the part of the bar the viewer can see, so a bar
 * wider than the view keeps one label in sight while it scrolls. The hover
 * card doesn't depend on the view; it comes from `describePeriodGridCell`.
 *
 * @public
 */
export type PeriodGridCellLabel = {
    text: string;
    labelX: number;
};

/**
 * Lay out a cell's label for the view `viewStart`..`viewEnd` (pixels from the
 * start of the grid's first year; an empty view means not measured yet).
 *
 * @public
 */
export function labelPeriodGridCell<V>(
    cell: PeriodGridCellLayout<V>,
    viewStart: number,
    viewEnd: number,
    format: PeriodGridValueFormatter<V>,
): PeriodGridCellLabel {
    const full = (value: V) => format(value, { compact: false });
    const center = (text: string) => periodGridLabelCenter(cell.left, cell.width, viewStart, viewEnd, periodGridTextWidth(text));

    switch (cell.kind) {
        case 'value': {
            const { value } = cell.period;
            const visible = visibleCellPart(cell.left, cell.width, viewStart, viewEnd).width;
            const arrows = cell.openStart || cell.openEnd ? 18 : 0;
            const text = fitPeriodGridText(
                full(value),
                format(value, { compact: true }),
                typeof value === 'string',
                Math.min(visible, cell.width) - arrows,
            );

            return { text, labelX: center(text) };
        }
        case 'several':
            return { text: severalValuesText(cell.parts, full, cell.width), labelX: cell.width / 2 };
        case 'empty': {
            const text = noValueText(cell.width);

            return { text, labelX: center(text) };
        }
    }
}

/**
 * A hover card: a title and the lines under it.
 *
 * @public
 */
export type PeriodGridHoverCard = {
    title: string;
    lines: string[];
};

/**
 * The hover card for a cell:
 *
 * - a value: the value, then "1 Jan 2026 → 31 Mar 2026 · 3 months";
 * - several values: the bucket ("Apr 2026"), then each part ("1–14 Apr: 6.000");
 * - no value: "No value", then the gap's span.
 *
 * @public
 */
export function describePeriodGridCell<V>(cell: PeriodGridCellLayout<V>, format: (value: V) => string): PeriodGridHoverCard {
    switch (cell.kind) {
        case 'value':
            return {
                title: format(cell.period.value),
                lines: [rangeWithDuration(cell.period.first_day, cell.period.last_day)],
            };
        case 'several':
            return {
                title: periodGridBucketLabel(cell.bucket),
                lines: cell.parts.map(
                    part => `${periodGridPartRangeText(part.first_day, part.last_day)}: ${part.value === null ? 'No value' : format(part.value)}`,
                ),
            };
        case 'empty':
            return { title: 'No value', lines: [rangeWithDuration(cell.first_day, cell.last_day)] };
    }
}

/**
 * "1 Jan 2026 → 31 Mar 2026"; an open start reads "No start date", an open end
 * "No end date".
 *
 * @public
 */
export function periodGridRangeText(firstDay: string | null, lastDay: string | null): string {
    return `${firstDay === null ? 'No start date' : periodGridDayText(firstDay)} → ${lastDay === null ? 'No end date' : periodGridDayText(lastDay)}`;
}

/**
 * How long the inclusive days run: whole months ("3 months") or whole years
 * ("2 years") when they start on a month's first day and end on a month's last,
 * else days ("17 days"). Empty when either end is open.
 *
 * @public
 */
export function periodGridDurationText(firstDay: string | null, lastDay: string | null): string {
    if (firstDay === null || lastDay === null) {
        return '';
    }

    const first = parseDay(firstDay);
    const last = parseDay(lastDay);

    if (first.day === 1 && last.day === daysInMonth(last.year, last.month)) {
        const months = (last.year - first.year) * 12 + last.month - first.month + 1;

        return months % 12 === 0 ? plural(months / 12, 'year') : plural(months, 'month');
    }

    const days = (Date.UTC(last.year, last.month, last.day) - Date.UTC(first.year, first.month, first.day)) / 86400000 + 1;

    return plural(days, 'day');
}

/**
 * The label of a bucket: "Apr 2026", "Q2 2026" or "2026".
 *
 * @public
 */
export function periodGridBucketLabel(bucket: TimelineBucket): string {
    switch (bucket.recurrence) {
        case 'monthly':
            return `${MONTHS[bucket.month - 1]} ${bucket.year}`;
        case 'quarterly':
            return `Q${bucket.quarter} ${bucket.year}`;
        case 'yearly':
            return String(bucket.year);
    }
}

/**
 * The bucket a name points at: its label as the From and Until selects show it ("Aug 2026", "Q3 2026", "2026"), its key
 * ("2026-08"), or the month spelled out ("August 2026"); case and spacing don't matter. Undefined when no bucket has that name.
 *
 * @public
 */
export function periodGridBucketNamed<B extends TimelineBucket>(buckets: readonly B[], name: string): B | undefined {
    const wanted = name.replace(/\s+/g, ' ').trim().toLowerCase();
    const spelled = wanted.replace(/^([a-z]{3})[a-z]*\.? (\d{4})$/, '$1 $2');

    return buckets.find(bucket => {
        const label = periodGridBucketLabel(bucket).toLowerCase();

        return label === wanted || label === spelled || bucket.key.toLowerCase() === wanted;
    });
}

function rangeWithDuration(firstDay: string | null, lastDay: string | null): string {
    const duration = periodGridDurationText(firstDay, lastDay);

    return `${periodGridRangeText(firstDay, lastDay)}${duration ? ` · ${duration}` : ''}`;
}

/**
 * A part of a bucket: "3 Apr", "1–14 Apr" or "20 Mar – 4 Apr".
 *
 * @public
 */
export function periodGridPartRangeText(firstDay: string, lastDay: string): string {
    const first = parseDay(firstDay);
    const last = parseDay(lastDay);

    if (firstDay === lastDay) {
        return `${first.day} ${MONTHS[first.month]}`;
    }

    if (first.year === last.year && first.month === last.month) {
        return `${first.day}–${last.day} ${MONTHS[first.month]}`;
    }

    return `${first.day} ${MONTHS[first.month]} – ${last.day} ${MONTHS[last.month]}`;
}

/**
 * "1 Jan 2026".
 *
 * @public
 */
export function periodGridDayText(day: string): string {
    const { year, month, day: date } = parseDay(day);

    return `${date} ${MONTHS[month]} ${year}`;
}

/** `month` is 0-based. */
function parseDay(day: string): { year: number; month: number; day: number } {
    return { year: Number(day.slice(0, 4)), month: Number(day.slice(5, 7)) - 1, day: Number(day.slice(8, 10)) };
}

/** `month` is 0-based; day 0 of the following month is this month's last day. */
function daysInMonth(year: number, month: number): number {
    return new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
}

function plural(count: number, unit: string): string {
    return `${count} ${unit}${count === 1 ? '' : 's'}`;
}
