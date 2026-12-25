import { render, screen } from '@testing-library/vue';
import { describe, expect, it } from 'vitest';
import { formatDuration, formatExact, formatNumber } from '@/stock-components/lib/formatWhen';
import { When } from './index';
import { whenAMonthAgo, whenAnHourAgo, whenEnvironment } from './When.fixtures';

describe('When', () => {
    it('writes a recent moment as time ago, with the exact local time as its title and the machine value in datetime', () => {
        render(When, { props: { value: whenAnHourAgo, componentEnvironment: whenEnvironment() } });
        const time = screen.getByText('1 hour ago');
        expect(time.getAttribute('title')).toBe('Dec 24, 2026, 10:00 AM');
        expect(time.getAttribute('datetime')).toBe('2026-12-24T09:00:00.000Z');
    });

    it('writes an old moment as a date, in the environment language and time zone', () => {
        render(When, { props: { value: whenAMonthAgo, componentEnvironment: whenEnvironment({ locale: 'da' }) } });
        expect(screen.getByText(/2026/).getAttribute('title')).toContain('24. nov. 2026');
    });

    it('shows nothing for a value it cannot read, and never the raw value', () => {
        const { container } = render(When, { props: { value: 'garbage', componentEnvironment: whenEnvironment() } });
        expect(container.textContent).not.toContain('garbage');
    });
});

describe('formatting in the reader terms', () => {
    const env = whenEnvironment();
    it('formats an exact local time', () => {
        expect(formatExact('2026-12-24T09:00:00Z', env)).toBe('Dec 24, 2026, 10:00 AM');
    });
    it('formats numbers with the grouping of the language', () => {
        expect(formatNumber(1234567.891, env)).toBe('1,234,567.89');
        expect(formatNumber(1234567.891, whenEnvironment({ locale: 'da' }))).toBe('1.234.567,89');
    });
    it('formats a duration as its two largest units', () => {
        expect(formatDuration(2 * 3_600_000 + 5 * 60_000 + 9_000, env)).toBe('2 hr, 5 min');
        expect(formatDuration(1_500, env)).toBe('1 sec');
    });
});
