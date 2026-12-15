import { describe, it, expect } from 'vitest';
import type { TimelineBucket, TimelinePeriod } from './timeline';
import { readTimelineBucket, timelineBuckets } from './timelineBuckets';

function period(first_day: string | null, last_day: string | null, value: number): TimelinePeriod<number> {
    return { first_day, last_day, value };
}

function bucketByKey(buckets: TimelineBucket[], key: string): TimelineBucket {
    const bucket = buckets.find(candidate => candidate.key === key);

    if (bucket === undefined) {
        throw new Error(`No bucket ${key}`);
    }

    return bucket;
}

describe('timelineBuckets', () => {
    it('gives twelve months per year, in order, each from its first to its last day', () => {
        const buckets = timelineBuckets('monthly', 2026, 2027);

        expect(buckets).toHaveLength(24);
        expect(buckets[0]).toEqual({
            recurrence: 'monthly',
            key: '2026-01',
            year: 2026,
            month: 1,
            first_day: '2026-01-01',
            last_day: '2026-01-31',
        });
        expect(buckets.map(bucket => bucket.key).slice(11, 13)).toEqual(['2026-12', '2027-01']);
        expect(bucketByKey(buckets, '2026-04').last_day).toBe('2026-04-30');
        expect(bucketByKey(buckets, '2027-12').last_day).toBe('2027-12-31');
    });

    it('ends February on the 29th in a leap year and the 28th otherwise', () => {
        expect(bucketByKey(timelineBuckets('monthly', 2028, 2028), '2028-02').last_day).toBe('2028-02-29');
        expect(bucketByKey(timelineBuckets('monthly', 2026, 2026), '2026-02').last_day).toBe('2026-02-28');
        expect(bucketByKey(timelineBuckets('monthly', 2100, 2100), '2100-02').last_day).toBe('2100-02-28');
        expect(bucketByKey(timelineBuckets('monthly', 2000, 2000), '2000-02').last_day).toBe('2000-02-29');
    });

    it('gives four quarters per year with their calendar edges', () => {
        const buckets = timelineBuckets('quarterly', 2028, 2028);

        expect(buckets).toEqual([
            { recurrence: 'quarterly', key: '2028-Q1', year: 2028, quarter: 1, first_day: '2028-01-01', last_day: '2028-03-31' },
            { recurrence: 'quarterly', key: '2028-Q2', year: 2028, quarter: 2, first_day: '2028-04-01', last_day: '2028-06-30' },
            { recurrence: 'quarterly', key: '2028-Q3', year: 2028, quarter: 3, first_day: '2028-07-01', last_day: '2028-09-30' },
            { recurrence: 'quarterly', key: '2028-Q4', year: 2028, quarter: 4, first_day: '2028-10-01', last_day: '2028-12-31' },
        ]);
    });

    it('gives one bucket per year', () => {
        expect(timelineBuckets('yearly', 2025, 2026)).toEqual([
            { recurrence: 'yearly', key: '2025', year: 2025, first_day: '2025-01-01', last_day: '2025-12-31' },
            { recurrence: 'yearly', key: '2026', year: 2026, first_day: '2026-01-01', last_day: '2026-12-31' },
        ]);
    });

    it('leaves no day between consecutive buckets', () => {
        const buckets = timelineBuckets('monthly', 2027, 2028);

        buckets.slice(1).forEach((bucket, i) => {
            const previous = buckets[i]!;
            const dayAfterPrevious = new Date(`${previous.last_day}T00:00:00Z`);
            dayAfterPrevious.setUTCDate(dayAfterPrevious.getUTCDate() + 1);

            expect(dayAfterPrevious.toISOString().slice(0, 10)).toBe(bucket.first_day);
        });
    });

    it('rejects a range that ends before it starts', () => {
        expect(() => timelineBuckets('yearly', 2027, 2026)).toThrow(RangeError);
    });
});

describe('readTimelineBucket', () => {
    const march = bucketByKey(timelineBuckets('monthly', 2026, 2026), '2026-03');

    it('is empty when no period touches the bucket', () => {
        const periods = [period(null, '2026-02-28', 1), period('2026-04-01', null, 2)];

        expect(readTimelineBucket(periods, march)).toEqual({ kind: 'empty' });
    });

    it('is empty for a row with no periods', () => {
        expect(readTimelineBucket([], march)).toEqual({ kind: 'empty' });
    });

    it('is single when one period covers the whole bucket, and carries that period', () => {
        const covering = period('2026-01-01', null, 5);

        expect(readTimelineBucket([period(null, '2025-12-31', 1), covering], march)).toEqual({
            kind: 'single',
            period: covering,
        });
    });

    it('is single when a period matches the bucket exactly', () => {
        const exact = period('2026-03-01', '2026-03-31', 5);

        expect(readTimelineBucket([exact], march)).toEqual({ kind: 'single', period: exact });
    });

    it('is single for a period open on both ends', () => {
        const forever = period(null, null, 5);

        expect(readTimelineBucket([forever], march)).toEqual({ kind: 'single', period: forever });
    });

    it('is several when the value changes inside the bucket, with the parts clipped to it', () => {
        const periods = [period('2026-01-01', '2026-03-14', 1), period('2026-03-15', null, 2)];

        expect(readTimelineBucket(periods, march)).toEqual({
            kind: 'several',
            parts: [
                { first_day: '2026-03-01', last_day: '2026-03-14', value: 1 },
                { first_day: '2026-03-15', last_day: '2026-03-31', value: 2 },
            ],
        });
    });

    it('is several when one period covers only part of the bucket, with the rest as no-value parts', () => {
        const periods = [period('2026-03-10', '2026-03-20', 7)];

        expect(readTimelineBucket(periods, march)).toEqual({
            kind: 'several',
            parts: [
                { first_day: '2026-03-01', last_day: '2026-03-09', value: null },
                { first_day: '2026-03-10', last_day: '2026-03-20', value: 7 },
                { first_day: '2026-03-21', last_day: '2026-03-31', value: null },
            ],
        });
    });

    it('marks a gap between two periods as a no-value part, whatever order the periods come in', () => {
        const periods = [period('2026-03-21', null, 2), period(null, '2026-03-10', 1)];

        expect(readTimelineBucket(periods, march)).toEqual({
            kind: 'several',
            parts: [
                { first_day: '2026-03-01', last_day: '2026-03-10', value: 1 },
                { first_day: '2026-03-11', last_day: '2026-03-20', value: null },
                { first_day: '2026-03-21', last_day: '2026-03-31', value: 2 },
            ],
        });
    });

    it('reads a leap-year February to its 29th day', () => {
        const february = bucketByKey(timelineBuckets('monthly', 2028, 2028), '2028-02');

        expect(readTimelineBucket([period('2028-02-01', '2028-02-28', 1)], february)).toEqual({
            kind: 'several',
            parts: [
                { first_day: '2028-02-01', last_day: '2028-02-28', value: 1 },
                { first_day: '2028-02-29', last_day: '2028-02-29', value: null },
            ],
        });
    });

    it('reads a quarter that a period ends inside', () => {
        const q2 = bucketByKey(timelineBuckets('quarterly', 2026, 2026), '2026-Q2');

        expect(readTimelineBucket([period(null, '2026-05-31', 3)], q2)).toEqual({
            kind: 'several',
            parts: [
                { first_day: '2026-04-01', last_day: '2026-05-31', value: 3 },
                { first_day: '2026-06-01', last_day: '2026-06-30', value: null },
            ],
        });
    });
});
