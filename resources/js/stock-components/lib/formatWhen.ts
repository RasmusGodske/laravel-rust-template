import type { ComponentEnvironment } from '@/stock-components/lib/componentEnvironment';

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/** A timestamp as the server writes it ("2026-12-18 15:50:03.2" or with a T and a Z), read as UTC when it names no zone. */
export function parseServerTime(value: string): Date | null {
    const text = value.trim().replace(' ', 'T');
    if (text === '') return null;
    const date = new Date(/(Z|[+-]\d{2}:?\d{2})$/.test(text) ? text : `${text}Z`);

    return Number.isNaN(date.getTime()) ? null : date;
}

/**
 * When something happened, for a table: "4 minutes ago" for the last week, then the date, in the environment's language
 * and time zone, measured against the environment's clock. An empty or unreadable value is the empty string.
 */
export function formatWhen(value: string, environment: Pick<ComponentEnvironment, 'locale' | 'timeZone' | 'now'>): string {
    const date = parseServerTime(value);
    if (date === null) return '';
    const age = environment.now.getTime() - date.getTime();
    const relative = new Intl.RelativeTimeFormat(environment.locale, { numeric: 'auto' });
    if (age < 0 || age < MINUTE) return relative.format(0, 'second');
    if (age < HOUR) return relative.format(-Math.floor(age / MINUTE), 'minute');
    if (age < DAY) return relative.format(-Math.floor(age / HOUR), 'hour');
    if (age < 7 * DAY) return relative.format(-Math.floor(age / DAY), 'day');

    return new Intl.DateTimeFormat(environment.locale, { dateStyle: 'medium', timeZone: environment.timeZone }).format(date);
}
