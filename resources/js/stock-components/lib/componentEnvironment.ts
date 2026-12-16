import { inject } from 'vue';
import type { InjectionKey } from 'vue';
import type { Translate } from './translate';

/** What the person's hand is: a finger on a screen, or a mouse. */
export type ComponentEnvironmentInput = 'touch' | 'pointer';
export type ComponentEnvironmentTheme = 'light' | 'dark';
export type ComponentEnvironmentFormFactor = 'phone' | 'tablet' | 'desktop';
/** What the component runs in: a browser, or one of the two apps that wrap the web app. */
export type ComponentEnvironmentRuntime = 'web' | 'android' | 'ios';
export type ComponentEnvironmentDirection = 'ltr' | 'rtl';
export type ComponentEnvironmentOrientation = 'portrait' | 'landscape';

/** The space the device keeps for itself (notch, home bar, rounded corners), in pixels. */
export interface ComponentEnvironmentSafeAreas {
    top: number;
    right: number;
    bottom: number;
    left: number;
}

/** Where the person is: a path and its query, read-only. */
export interface ComponentEnvironmentLocation {
    path: string;
    query: Record<string, string>;
}

/**
 * Everything a component would otherwise ask the browser for, as one object that arrives through one required prop,
 * `componentEnvironment`. A component never reads the window, the screen, the clock or the browser's locale: it reads
 * this, so the same component can be shown as on any device (a phone artboard, a preview inside the app).
 *
 * `ComponentEnvironmentRoot` creates it; the fields are reactive, so a resized viewport re-lays-out what reads them.
 */
export interface ComponentEnvironment {
    /** The viewport's width in pixels. */
    width: number;
    /** The viewport's height in pixels. */
    height: number;
    /** Derived from the width and the height. */
    orientation: ComponentEnvironmentOrientation;
    input: ComponentEnvironmentInput;
    theme: ComponentEnvironmentTheme;
    /**
     * The element overlays render into and position and size against: a box that seals its contents. `null` until the
     * root has been drawn; an overlay only opens after that.
     */
    viewport: HTMLElement | null;
    /**
     * Whether the viewport is the whole window (the app's own root) and not a box inside a page (a preview). A modal over
     * the whole window locks the page's scrolling and makes the page inert; inside a preview the page around stays usable.
     */
    viewportCoversWindow: boolean;
    safeAreas: ComponentEnvironmentSafeAreas;
    reducedMotion: boolean;
    formFactor: ComponentEnvironmentFormFactor;
    runtime: ComponentEnvironmentRuntime;
    /** A BCP 47 tag, for example `da-DK`. It is also the `lang` of the environment's container. */
    locale: string;
    /** The reading direction of the locale, the `dir` of the environment's container: layout follows it through CSS, the few components that need it in code read it here. */
    direction: ComponentEnvironmentDirection;
    /** The app's own text in the locale, from the Fluent files of the modules. */
    translate: Translate;
    /** An IANA zone, for example `Europe/Copenhagen`. */
    timeZone: string;
    /** The clock: what "now" is. */
    now: Date;
    location: ComponentEnvironmentLocation;
}

export const ComponentEnvironmentKey: InjectionKey<ComponentEnvironment> = Symbol('component-environment');

/** The environment of the nearest `ComponentEnvironmentRoot`; throws when there is none, since nothing may guess one. */
export function useComponentEnvironment(): ComponentEnvironment {
    const environment = inject(ComponentEnvironmentKey, null);
    if (environment === null) {
        throw new Error('useComponentEnvironment() was called outside a ComponentEnvironmentRoot.');
    }

    return environment;
}
