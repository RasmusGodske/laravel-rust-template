/**
 * Settings for a `ComponentEnvironmentRoot` as plain data: a phone with touch, a narrow desktop and a desktop with a
 * fixed clock. The page's artboards and the tests render these; `settings` builds one with a few fields changed.
 */
import type {
    ComponentEnvironmentFormFactor,
    ComponentEnvironmentInput,
    ComponentEnvironmentLocation,
    ComponentEnvironmentRuntime,
    ComponentEnvironmentSafeAreas,
    ComponentEnvironmentTheme,
} from '@/stock-components/lib/componentEnvironment';

export interface ComponentEnvironmentSettings {
    input: ComponentEnvironmentInput;
    theme: ComponentEnvironmentTheme;
    safeAreas: ComponentEnvironmentSafeAreas;
    reducedMotion: boolean;
    formFactor?: ComponentEnvironmentFormFactor;
    runtime: ComponentEnvironmentRuntime;
    locale: string;
    timeZone: string;
    now: Date;
    location: ComponentEnvironmentLocation;
}

/** A fixed clock: the same minute on every run. */
export const FIXED_NOW = new Date('2026-12-03T09:30:00.000Z');

const desktop: ComponentEnvironmentSettings = {
    input: 'pointer',
    theme: 'light',
    safeAreas: { top: 0, right: 0, bottom: 0, left: 0 },
    reducedMotion: false,
    runtime: 'web',
    locale: 'en-GB',
    timeZone: 'Europe/Copenhagen',
    now: FIXED_NOW,
    location: { path: '/documents', query: {} },
};

export const componentEnvironmentStories: { name: string; width: number; height: number; settings: ComponentEnvironmentSettings }[] = [
    {
        name: 'Phone with touch',
        width: 390,
        height: 640,
        settings: { ...desktop, input: 'touch', runtime: 'ios', safeAreas: { top: 47, right: 0, bottom: 34, left: 0 }, locale: 'da-DK' },
    },
    { name: 'Narrow desktop', width: 520, height: 420, settings: desktop },
    { name: 'Fixed clock', width: 640, height: 240, settings: desktop },
];

/** The settings of the story with this name. */
export function settings(name: string, changes: Partial<ComponentEnvironmentSettings> = {}): ComponentEnvironmentSettings {
    const story = componentEnvironmentStories.find(candidate => candidate.name === name);
    if (story === undefined) throw new Error(`No component environment story called ${name}`);

    return { ...story.settings, ...changes };
}
