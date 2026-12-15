import { describe, expect, it } from 'vitest';
import type { TimelinePeriod } from '@/stock-components/lib/timeline';
import { renderPeriodGrid } from './PeriodGrid.harness';
import type { PeriodGridRow } from './periodGridLayout';

/**
 * PeriodGrid — behaviour from props: what each row draws, the hover cards, the
 * Today button and value formatting. Placement of labels in the visible part
 * of a bar depends on layout geometry, so it is asserted in the pure tests.
 */

const TODAY = '2026-10-06';

const p = (first_day: string | null, last_day: string | null, value: number | string): TimelinePeriod<number | string> => ({
    first_day,
    last_day,
    value,
});

const row = (
    label: string,
    recurrence: PeriodGridRow<number | string>['recurrence'],
    periods: TimelinePeriod<number | string>[],
): PeriodGridRow<number | string> => ({ key: label.toLowerCase().replace(/ /g, '_'), label, recurrence, periods });

const en = (value: number | string, { compact }: { compact: boolean }) =>
    typeof value === 'number' ? (compact && value >= 1000 ? `${value / 1000}k` : value.toLocaleString('en-US')) : value;

describe('PeriodGrid', () => {
    it('labels each row, with a default from the row label', () => {
        const h = renderPeriodGrid({
            rows: [row('Monthly hours target', 'monthly', []), row('Annual cap', 'yearly', [])],
            today: TODAY,
        });
        expect(h.rowLabels()).toEqual(['Monthly hours target', 'Annual cap']);
    });

    it('draws a value one period covers as one bar across its buckets', () => {
        const h = renderPeriodGrid({
            rows: [row('Quota', 'quarterly', [p('2026-01-01', '2026-06-30', 80000)])],
            today: TODAY,
            formatValue: en,
        });
        expect(h.cellNames('Quota')).toEqual(['80,000, 1 Jan 2026 → 30 Jun 2026 · 6 months']);
        expect(h.cellTexts('Quota')).toEqual(['80,000']);
    });

    it('draws an open-ended value to the edges', () => {
        const h = renderPeriodGrid({ rows: [row('Employer number', 'monthly', [p(null, null, '4471')])], today: TODAY });
        expect(h.cellNames('Employer number')).toEqual(['4471, No start date → No end date']);
    });

    it('draws a bucket holding two values as one cell that says so', () => {
        const h = renderPeriodGrid({
            rows: [row('Bonus', 'monthly', [p(null, '2026-04-14', 6000), p('2026-04-15', null, 6500)])],
            today: TODAY,
            formatValue: en,
        });
        expect(h.cellTexts('Bonus')).toEqual(['6,000', '2 values', '6,500']);
        expect(h.cellNames('Bonus')[1]).toBe('Apr 2026, 1–14 Apr: 6,000, 15–30 Apr: 6,500');
    });

    it('shows both values in a bucket wide enough for them', () => {
        const h = renderPeriodGrid({
            rows: [row('Bonus', 'quarterly', [p(null, '2026-04-14', 6000), p('2026-04-15', null, 6500)])],
            today: TODAY,
            formatValue: en,
        });
        expect(h.cellTexts('Bonus')[1]).toBe('6,000 / 6,500');
    });

    it('draws a stretch without a value as "No value", never a default', () => {
        const h = renderPeriodGrid({
            rows: [row('Car allowance', 'monthly', [p(null, '2026-03-31', 2500), p('2026-06-01', null, 3000)])],
            today: TODAY,
            formatValue: en,
        });
        expect(h.cellTexts('Car allowance')).toEqual(['2,500', 'No value', '3,000']);
        expect(h.cellNames('Car allowance')[1]).toBe('No value, 1 Apr 2026 → 31 May 2026 · 2 months');
    });

    it('draws nothing for a row with no values', () => {
        const h = renderPeriodGrid({ rows: [row('Car allowance', 'monthly', [])], today: TODAY });
        expect(h.cellNames('Car allowance')).toEqual([]);
    });

    it('reads each row at its own recurrence in one grid', () => {
        const periods = [p(null, '2026-04-14', 6000), p('2026-04-15', null, 6500)];
        const h = renderPeriodGrid({
            rows: [row('Monthly', 'monthly', periods), row('Quarterly', 'quarterly', periods), row('Yearly', 'yearly', periods)],
            today: TODAY,
            formatValue: en,
        });
        expect(h.cellTexts('Monthly')).toEqual(['6,000', '2 values', '6,500']);
        expect(h.cellNames('Quarterly')[1]).toMatch(/^Q2 2026, /);
        expect(h.cellNames('Yearly')[1]).toMatch(/^2026, 1 Jan – 14 Apr: 6,000, 15 Apr – 31 Dec: 6,500$/);
    });

    it('formats values with formatValue, asking for the compact form when a bar is narrow', () => {
        const h = renderPeriodGrid({
            rows: [row('Bonus', 'monthly', [p('2026-07-01', '2026-07-31', 8000), p('2026-08-01', '2026-12-31', 9500)])],
            today: TODAY,
            formatValue: (value, { compact }) => (compact ? `${Number(value) / 1000}k` : `${value} kr.`),
        });
        expect(h.cellTexts('Bonus')).toEqual(['8k', '9500 kr.']);
        expect(h.cellNames('Bonus')[0]).toBe('8000 kr., 1 Jul 2026 → 31 Jul 2026 · 1 month');
    });

    it('formats numbers by default', () => {
        const h = renderPeriodGrid({ rows: [row('Rate', 'yearly', [p(null, null, 0.065)])], today: TODAY });
        expect(h.cellTexts('Rate')).toEqual(['0.065']);
    });

    it('shows the hover card for a value', async () => {
        const h = renderPeriodGrid({
            rows: [row('Bonus', 'monthly', [p(null, '2026-04-14', 6000), p('2026-04-15', '2026-06-30', 6500), p('2026-09-01', null, 8000)])],
            today: TODAY,
            formatValue: en,
        });
        expect(await h.hoverCard('Bonus', '6,500')).toEqual([
            '6,500',
            '15 Apr 2026 → 30 Jun 2026 · 77 days',
            'Double-click to select the whole period',
        ]);
    });

    it('leaves the editing hint off a read-only hover card', async () => {
        const h = renderPeriodGrid({
            rows: [row('Bonus', 'monthly', [p('2026-04-15', '2026-06-30', 6500)])],
            today: TODAY,
            formatValue: en,
            readonly: true,
        });
        expect(await h.hoverCard('Bonus', '6,500')).toEqual(['6,500', '15 Apr 2026 → 30 Jun 2026 · 77 days']);
    });

    it('shows the hover card for a gap', async () => {
        const h = renderPeriodGrid({
            rows: [row('Bonus', 'monthly', [p(null, '2026-06-30', 6500), p('2026-09-01', null, 8000)])],
            today: TODAY,
            formatValue: en,
        });
        expect(await h.hoverCard('Bonus', 'No value')).toEqual(['No value', '1 Jul 2026 → 31 Aug 2026 · 2 months']);
    });

    it('shows the hover card for several values', async () => {
        const h = renderPeriodGrid({
            rows: [row('Bonus', 'monthly', [p(null, '2026-04-14', 6000), p('2026-04-15', null, 6500)])],
            today: TODAY,
            formatValue: en,
        });
        expect(await h.hoverCard('Bonus', 'Apr 2026')).toEqual(['Apr 2026', '1–14 Apr: 6,000', '15–30 Apr: 6,500']);
    });

    it("opens on today's year rather than at the start of its range", () => {
        const h = renderPeriodGrid({ rows: [row('Bonus', 'monthly', [p('2020-01-01', null, 1)])], today: TODAY });
        expect(h.isAtStart()).toBe(false);
    });

    it('scrolls back to today with the Today button', async () => {
        const h = renderPeriodGrid({ rows: [row('Bonus', 'monthly', [p('2020-01-01', null, 1)])], today: TODAY });
        await h.scrollToStart();
        expect(h.isAtStart()).toBe(true);

        await h.clickToday();
        await h.waitUntilScrolledFromStart();
    });

    it('names the row-label column even without a heading', () => {
        expect(renderPeriodGrid({ rows: [], today: TODAY }).columnHeaders()).toEqual(['Row', 'Timeline']);
        expect(renderPeriodGrid({ rows: [], today: TODAY, rowHeading: 'Field' }).columnHeaders()).toEqual(['Field', 'Timeline']);
    });

    it('re-lays out only the cells in view when it scrolls, however long the history', async () => {
        // Two rows whose value changes every month for ten years: 240 cells, 480 formats if
        // every cell re-laid out. Two rows keep the render cheap enough for a loaded machine.
        const months = Array.from({ length: 120 }, (_, i) => {
            const year = 2017 + Math.floor(i / 12);
            const month = String((i % 12) + 1).padStart(2, '0');
            const last = new Date(Date.UTC(year, (i % 12) + 1, 0)).toISOString().slice(0, 10);

            return p(`${year}-${month}-01`, last, i);
        });
        let calls = 0;
        const h = renderPeriodGrid({
            rows: Array.from({ length: 2 }, (_, i) => row(`Person ${i + 1}`, 'monthly', months)),
            today: TODAY,
            viewportWidth: 1158,
            formatValue: value => {
                calls++;
                return String(value);
            },
        });

        calls = 0;
        await h.scrollBy(-120);

        // 910px of lanes show ~16 monthly cells per row; each label formats its
        // value at most twice (full, compact). Cells out of view don't recompute,
        // and no hover card recomputes on scroll.
        expect(calls).toBeGreaterThan(0);
        expect(calls).toBeLessThanOrEqual(2 * 17 * 2);
    });

    it('marks the grid read-only', () => {
        expect(renderPeriodGrid({ rows: [], today: TODAY, readonly: true }).hasReadOnlyBadge()).toBe(true);
        expect(renderPeriodGrid({ rows: [], today: TODAY }).hasReadOnlyBadge()).toBe(false);
    });
});
