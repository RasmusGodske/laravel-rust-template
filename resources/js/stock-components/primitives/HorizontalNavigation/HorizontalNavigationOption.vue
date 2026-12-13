<script setup lang="ts">
/**
 * HorizontalNavigationOption — one option in a HorizontalNavigation bar.
 *
 * Two shapes, chosen by whether `href` is set:
 *  - no `href` → a `<button>` that selects this option (sets the bar's v-model);
 *  - `href`    → the INJECTED design-system link (Inertia `<Link>` in the app, a
 *    plain `<a>` standalone), for cross-route navigation — the LinkButton pattern.
 * Either way the active option is styled the same and carries `aria-current`.
 *
 * `#default` is the label; `icon` is an optional leading icon component; `badge`
 * renders a trailing neutral count Badge (a metric's tab, say).
 *
 * Isolated primitive — reads its active state from the parent bar via inject.
 * @see HorizontalNavigation.vue
 */
import { computed, inject, useAttrs } from 'vue';
import type { Component, HTMLAttributes, PropType } from 'vue';
import { Button as SdkButton } from '@ui-sdk/vue/button';
import { cn } from '@/stock-components/lib/cn';
import { useDesignSystemLink } from '@/stock-components/lib/link';
import { Badge } from '@/stock-components/primitives/Badge';
import { HORIZONTAL_NAVIGATION_KEY } from './context';
import { horizontalNavOptionBase, horizontalNavOptionInactive, horizontalNavOptionActive } from './horizontalNavigation.styles';

defineOptions({ inheritAttrs: false });

const props = defineProps({
    /** This option's key — compared to the bar's v-model for the active state. */
    value: {
        type: String,
        required: true,
    },
    /** When set, the option navigates (renders the injected link) instead of selecting. */
    href: {
        type: String,
        default: undefined,
    },
    /** Optional leading icon component (the consumer passes whatever it wants). */
    icon: {
        type: Object as PropType<Component>,
        default: undefined,
    },
    /** Optional trailing count badge (`number | null`, matching the count-badge convention). */
    badge: {
        type: Number as PropType<number | null>,
        default: null,
    },
    class: {
        type: [String, Array, Object] as PropType<HTMLAttributes['class']>,
        default: undefined,
    },
});

const nav = inject(HORIZONTAL_NAVIGATION_KEY, undefined);
const isActive = computed(() => nav?.active.value === props.value);

const optionClass = computed(() =>
    cn(horizontalNavOptionBase, isActive.value ? horizontalNavOptionActive : horizontalNavOptionInactive, props.class),
);

const attrs = useAttrs();
// A parent's own click listener merged onto the option runs after the page's handler: merged into the SDK button's own
// `onClick` it would make that a list the SDK cannot call. Read when used: `attrs` is not reactive.
const passthroughAttrs = (): Record<string, unknown> => Object.fromEntries(Object.entries(attrs).filter(([name]) => name !== 'onClick'));

function onPress(event: MouseEvent): void {
    if (props.href === undefined) nav?.select(props.value);
    const listener = attrs.onClick as ((event: MouseEvent) => unknown) | ((event: MouseEvent) => unknown)[] | undefined;
    for (const handler of Array.isArray(listener) ? listener : listener ? [listener] : []) handler(event);
}

const LinkComponent = useDesignSystemLink();
</script>

<template>
    <SdkButton v-bind="{ ...passthroughAttrs() }" :aria-current="isActive ? 'true' : undefined" :class="optionClass" :onClick="onPress">
        <template v-if="href !== undefined" #render="{ props: sdkProps }">
            <component :is="LinkComponent" v-bind="sdkProps" :href="href">
                <component :is="icon" v-if="icon" aria-hidden="true" class="size-4" />
                <slot />
                <Badge v-if="badge !== null" intent="neutral" variant="subtle" class="tabular-nums" aria-hidden="true">{{ badge }}</Badge>
            </component>
        </template>
        <template v-if="href === undefined">
            <component :is="icon" v-if="icon" aria-hidden="true" class="size-4" />
            <slot />
            <Badge v-if="badge !== null" intent="neutral" variant="subtle" class="tabular-nums" aria-hidden="true">{{ badge }}</Badge>
        </template>
    </SdkButton>
</template>
