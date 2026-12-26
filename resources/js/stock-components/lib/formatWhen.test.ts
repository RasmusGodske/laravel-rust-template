import { describe, expect, it } from 'vitest';
import { formatWhen, parseServerTime } from './formatWhen';

const environment = { locale: 'en-GB', timeZone: 'Europe/Copenhagen', now: new Date('2026-12-18T16:00:00Z') };

describe('formatWhen', () => {
    it('reads a server timestamp with no zone as UTC, with a space or a T', () => {
        expect(parseServerTime('2026-12-18 15:50:03.20568')?.toISOString()).toBe('2026-12-18T15:50:03.205Z');
        expect(parseServerTime('2026-12-18T15:50:03Z')?.toISOString()).toBe('2026-12-18T15:50:03.000Z');
        expect(parseServerTime('2026-12-18T17:50:03+02:00')?.toISOString()).toBe('2026-12-18T15:50:03.000Z');
    });

    it('says how long ago for the last week', () => {
        expect(formatWhen('2026-12-18 15:59:40', environment)).toBe('now');
        expect(formatWhen('2026-12-18 15:50:00', environment)).toBe('10 minutes ago');
        expect(formatWhen('2026-12-18 13:00:00', environment)).toBe('3 hours ago');
        expect(formatWhen('2026-12-17 16:00:00', environment)).toBe('yesterday');
        expect(formatWhen('2026-12-14 16:00:00', environment)).toBe('4 days ago');
    });

    it('says how long ahead for the coming week, and never calls a future moment now', () => {
        expect(formatWhen('2026-12-18 16:00:30', environment)).toBe('now');
        expect(formatWhen('2026-12-18 16:10:00', environment)).toBe('in 10 minutes');
        expect(formatWhen('2026-12-18 19:00:00', environment)).toBe('in 3 hours');
        expect(formatWhen('2026-12-19 16:00:00', environment)).toBe('tomorrow');
        expect(formatWhen('2026-12-22 16:00:00', environment)).toBe('in 4 days');
        expect(formatWhen('2027-01-17 16:00:00', environment)).toBe('17 Jan 2027');
        expect(formatWhen('2026-12-18 15:59:30', environment)).toBe('now');
    });

    it('gives the date after a week, in the environment’s language and zone', () => {
        expect(formatWhen('2026-12-01 23:30:00', environment)).toBe('2 Dec 2026');
        expect(formatWhen('2026-12-01 23:30:00', { ...environment, locale: 'da-DK' })).toBe('2. dec. 2026');
    });

    it('is empty for an empty or unreadable value', () => {
        expect(formatWhen('', environment)).toBe('');
        expect(formatWhen('not a time', environment)).toBe('');
    });
});
