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
 * When something happened or will, for a table: "4 minutes ago" or "in 4 minutes" within the week either side of the environment's clock, then the
 * date, in the environment's language and time zone. Under a minute either way is "now". An empty or unreadable value is the empty string.
 */
export function formatWhen(value: string, environment: Pick<ComponentEnvironment, 'locale' | 'timeZone' | 'now'>): string {
    const date = parseServerTime(value);
    if (date === null) return '';
    const difference = date.getTime() - environment.now.getTime();
    const distance = Math.abs(difference);
    const sign = difference < 0 ? -1 : 1;
    const relative = new Intl.RelativeTimeFormat(environment.locale, { numeric: 'auto' });
    if (distance < MINUTE) return relative.format(0, 'second');
    if (distance < HOUR) return relative.format(sign * Math.floor(distance / MINUTE), 'minute');
    if (distance < DAY) return relative.format(sign * Math.floor(distance / HOUR), 'hour');
    if (distance < 7 * DAY) return relative.format(sign * Math.floor(distance / DAY), 'day');

    return new Intl.DateTimeFormat(environment.locale, { dateStyle: 'medium', timeZone: environment.timeZone }).format(date);
}

/** The exact local time of a server timestamp, in the environment's language and time zone ("Dec 24, 2026, 11:05 AM"). An unreadable value is the empty string. */
export function formatExact(value: string, environment: Pick<ComponentEnvironment, 'locale' | 'timeZone'>): string {
    const date = parseServerTime(value);
    if (date === null) return '';

    return new Intl.DateTimeFormat(environment.locale, { dateStyle: 'medium', timeStyle: 'short', timeZone: environment.timeZone }).format(date);
}

/** A number as the reader writes it: grouping and decimal sign of the environment's language and region. */
export function formatNumber(value: number, environment: Pick<ComponentEnvironment, 'locale'>, maximumFractionDigits = 2): string {
    return new Intl.NumberFormat(environment.locale, { maximumFractionDigits }).format(value);
}

/** A length of time given in milliseconds, as its two largest whole units in the reader's language ("2 hr, 5 min"); under a second it is "less than a second". */
export function formatDuration(milliseconds: number, environment: Pick<ComponentEnvironment, 'locale'>): string {
    const units: [Intl.NumberFormatOptions['unit'], number][] = [
        ['day', 86_400_000],
        ['hour', 3_600_000],
        ['minute', 60_000],
        ['second', 1_000],
    ];
    let rest = Math.max(0, Math.floor(milliseconds));
    const parts: string[] = [];
    for (const [unit, size] of units) {
        const count = Math.floor(rest / size);
        if (count > 0 && parts.length < 2) {
            parts.push(new Intl.NumberFormat(environment.locale, { style: 'unit', unit, unitDisplay: 'short' }).format(count));
            rest -= count * size;
        }
    }
    return parts.length > 0
        ? parts.join(', ')
        : new Intl.NumberFormat(environment.locale, { style: 'unit', unit: 'second', unitDisplay: 'long' }).format(0).replace(/0/, '<1');
}
