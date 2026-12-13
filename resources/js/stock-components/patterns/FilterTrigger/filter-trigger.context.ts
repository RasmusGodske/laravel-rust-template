import type { InjectionKey } from 'vue';

/**
 * Coordination contract a FilterBar provides so its child FilterTriggers open
 * one-at-a-time. A FilterTrigger rendered outside a bar never sees this and
 * stays self-managed (uncontrolled) or caller-controlled via v-model:open.
 *
 * Identity is a per-trigger `symbol` created inside each FilterTrigger — the
 * bar tracks only which one is open, so no explicit registration is needed.
 */
export interface FilterBarContext {
    /** Whether the trigger with this identity is the currently-open one. */
    isOpen: (id: symbol) => boolean;
    /** Open the trigger with this identity (closing any other), or close it. */
    setOpen: (id: symbol, open: boolean) => void;
}

export const filterBarContextKey: InjectionKey<FilterBarContext> = Symbol('filterBarContext');
