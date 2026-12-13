<script setup lang="ts">
/**
 * Canonical HorizontalNavigation primitive — a full-width horizontal navigation
 * bar for switching between sibling views (or navigating between routes).
 *
 * DELIBERATELY DECOUPLED FROM CONTENT: unlike a tabs-with-panels component, this
 * renders ONLY the bar — no content slot, no panels. The consumer renders the
 * active view itself, keyed off the bound `v-model`. That separation is the whole
 * point: the bar stays a thin, reusable navigation surface that reads as one
 * connected element regardless of what (if anything) it sits above.
 *
 * `v-model` holds the active option's `value`. Options are declared as
 * `HorizontalNavigationOption` children; the active key + a setter reach them via
 * provide/inject, so a stacked sub-navigation (a second bar below) each scopes
 * its own state.
 *
 * Isolated primitive — props/slots in, `v-model` out, no app context. The href
 * variant of an option renders through the INJECTED design-system link.
 */
import { computed, provide } from 'vue';
import type { HTMLAttributes, PropType } from 'vue';
import { cn } from '@/stock-components/lib/cn';
import { horizontalNavBase } from './horizontalNavigation.styles';
import { HORIZONTAL_NAVIGATION_KEY } from './context';

const props = defineProps({
    /** Accessible name for the navigation landmark (e.g. "Workbench sections"). */
    ariaLabel: {
        type: String,
        default: undefined,
    },
    class: {
        type: [String, Array, Object] as PropType<HTMLAttributes['class']>,
        default: undefined,
    },
});

const active = defineModel<string>();

provide(HORIZONTAL_NAVIGATION_KEY, {
    active: computed(() => active.value),
    select: (value: string) => {
        active.value = value;
    },
});
</script>

<template>
    <nav :aria-label="ariaLabel" :class="cn(horizontalNavBase, props.class)">
        <slot />
    </nav>
</template>
