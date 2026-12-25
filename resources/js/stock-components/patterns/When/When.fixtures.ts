import type { ComponentEnvironment } from '@/stock-components/lib/componentEnvironment';

/** When's fixtures: a moment an hour before the environment's clock, and one a month before. */
export const whenNowIso = '2026-12-24T10:00:00.000Z';
export const whenAnHourAgo = '2026-12-24T09:00:00.000Z';
export const whenAMonthAgo = '2026-11-24T09:00:00.000000Z';
export const whenEnvironment = (overrides: Partial<ComponentEnvironment> = {}): ComponentEnvironment =>
    ({ locale: 'en', timeZone: 'Europe/Copenhagen', now: new Date(whenNowIso), ...overrides }) as ComponentEnvironment;
