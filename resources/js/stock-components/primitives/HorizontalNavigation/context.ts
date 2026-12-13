import type { ComputedRef, InjectionKey } from 'vue';

/**
 * The context a HorizontalNavigation provides to its Options — the active key and
 * a setter. Provide/inject (not props) so options compose freely as children and
 * a nested/stacked navigation each provides its own scope.
 */
interface HorizontalNavigationContext {
    active: ComputedRef<string | undefined>;
    select: (value: string) => void;
}

export const HORIZONTAL_NAVIGATION_KEY: InjectionKey<HorizontalNavigationContext> = Symbol('horizontal-navigation');
