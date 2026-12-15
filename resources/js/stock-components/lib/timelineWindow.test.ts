import { describe, it, expect } from 'vitest';
import { computeTimelineWindow } from './timelineWindow';

const APPROX_MONTH_MS = 30 * 24 * 60 * 60 * 1000;
const NOW = new Date('2026-09-30T12:00:00Z');

describe('computeTimelineWindow', () => {
    it('pads the earliest day by ~a month and runs ~6 months past now when all data is in the past', () => {
        const { start, end } = computeTimelineWindow(['2026-01-01', '2026-02-28'], NOW);

        expect(start.getTime()).toBe(new Date('2026-01-01').getTime() - APPROX_MONTH_MS);
        expect(end.getTime()).toBe(NOW.getTime() + APPROX_MONTH_MS * 7);
    });

    it('extends past the future floor when the latest day is further out', () => {
        const { end } = computeTimelineWindow(['2026-01-01', '2030-01-01'], NOW);

        expect(end.getTime()).toBe(new Date('2030-01-01').getTime() + APPROX_MONTH_MS);
    });

    it('ignores open-ended (null / undefined) days', () => {
        const { start } = computeTimelineWindow([null, '2026-05-01', undefined, '2026-02-01'], NOW);

        expect(start.getTime()).toBe(new Date('2026-02-01').getTime() - APPROX_MONTH_MS);
    });

    it('with no days runs from 1 January of the current year to the future floor', () => {
        const { start, end } = computeTimelineWindow([], NOW);

        expect(start.getTime()).toBe(new Date('2026-01-01').getTime());
        expect(end.getTime()).toBe(NOW.getTime() + APPROX_MONTH_MS * 6);
    });
});
