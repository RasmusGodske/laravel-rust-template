import { describe, it, expect } from 'vitest';
import { createTimelineScale } from './timelineScale';

const JAN_1 = new Date('2024-01-01T00:00:00Z');
const JAN_31 = new Date('2024-01-31T00:00:00Z');
const WIDTH = 1000;

describe('createTimelineScale', () => {
    describe('x(date) — date to pixel', () => {
        it('maps start to 0', () => {
            const scale = createTimelineScale(JAN_1, JAN_31, WIDTH);
            expect(scale.x(JAN_1)).toBe(0);
        });

        it('maps end to width', () => {
            const scale = createTimelineScale(JAN_1, JAN_31, WIDTH);
            expect(scale.x(JAN_31)).toBe(WIDTH);
        });

        it('maps midpoint to width/2', () => {
            const scale = createTimelineScale(JAN_1, JAN_31, WIDTH);
            const mid = new Date((JAN_1.getTime() + JAN_31.getTime()) / 2);
            expect(scale.x(mid)).toBeCloseTo(WIDTH / 2, 5);
        });

        it('extrapolates linearly for dates before start', () => {
            const scale = createTimelineScale(JAN_1, JAN_31, WIDTH);
            const beforeStart = new Date(JAN_1.getTime() - (JAN_31.getTime() - JAN_1.getTime()));
            // One full span before start → should be -WIDTH
            expect(scale.x(beforeStart)).toBeCloseTo(-WIDTH, 5);
        });

        it('extrapolates linearly for dates after end', () => {
            const scale = createTimelineScale(JAN_1, JAN_31, WIDTH);
            const afterEnd = new Date(JAN_31.getTime() + (JAN_31.getTime() - JAN_1.getTime()));
            // One full span after end → should be 2 × WIDTH
            expect(scale.x(afterEnd)).toBeCloseTo(2 * WIDTH, 5);
        });
    });

    describe('date(px) — pixel to date', () => {
        it('maps 0 to start', () => {
            const scale = createTimelineScale(JAN_1, JAN_31, WIDTH);
            expect(scale.date(0).getTime()).toBe(JAN_1.getTime());
        });

        it('maps width to end', () => {
            const scale = createTimelineScale(JAN_1, JAN_31, WIDTH);
            expect(scale.date(WIDTH).getTime()).toBe(JAN_31.getTime());
        });

        it('round-trips: date(x(d)) ≈ d', () => {
            const scale = createTimelineScale(JAN_1, JAN_31, WIDTH);
            const d = new Date('2024-01-15T12:00:00Z');
            expect(scale.date(scale.x(d)).getTime()).toBeCloseTo(d.getTime(), -1);
        });

        it('extrapolates linearly for pixels before 0', () => {
            const scale = createTimelineScale(JAN_1, JAN_31, WIDTH);
            const d = scale.date(-WIDTH);
            const expected = new Date(JAN_1.getTime() - (JAN_31.getTime() - JAN_1.getTime()));
            expect(d.getTime()).toBeCloseTo(expected.getTime(), -1);
        });

        it('extrapolates linearly for pixels after width', () => {
            const scale = createTimelineScale(JAN_1, JAN_31, WIDTH);
            const d = scale.date(2 * WIDTH);
            const expected = new Date(JAN_31.getTime() + (JAN_31.getTime() - JAN_1.getTime()));
            expect(d.getTime()).toBeCloseTo(expected.getTime(), -1);
        });
    });

    describe('exposed properties', () => {
        it('exposes start, end, and width', () => {
            const scale = createTimelineScale(JAN_1, JAN_31, WIDTH);
            expect(scale.start).toBe(JAN_1);
            expect(scale.end).toBe(JAN_31);
            expect(scale.width).toBe(WIDTH);
        });
    });

    describe('divide-by-zero guard', () => {
        it('x() returns 0 when start === end', () => {
            const scale = createTimelineScale(JAN_1, JAN_1, WIDTH);
            expect(scale.x(JAN_1)).toBe(0);
            expect(scale.x(JAN_31)).toBe(0);
        });

        it('date() returns start when start === end', () => {
            const scale = createTimelineScale(JAN_1, JAN_1, WIDTH);
            expect(scale.date(0).getTime()).toBe(JAN_1.getTime());
            expect(scale.date(500).getTime()).toBe(JAN_1.getTime());
        });

        it('x() returns 0 when width is 0', () => {
            const scale = createTimelineScale(JAN_1, JAN_31, 0);
            expect(scale.x(JAN_1)).toBe(0);
            expect(scale.x(JAN_31)).toBe(0);
        });

        it('date() returns start when width is 0', () => {
            const scale = createTimelineScale(JAN_1, JAN_31, 0);
            expect(scale.date(0).getTime()).toBe(JAN_1.getTime());
        });
    });
});
