<script setup lang="ts">
import type { PropType } from 'vue';
import { runPageClickHandlers } from '@/stock-components/lib/pageClickHandlers';
import { useDesignSystemLink } from '@/stock-components/lib/link';
import { Button } from '@/stock-components/primitives/Button';
import type { ButtonSize, ButtonVariants } from '@/stock-components/primitives/Button';

const props = defineProps({
    href: {
        type: String,
        required: true,
    },
    variant: {
        type: String as PropType<ButtonVariants['variant']>,
        default: undefined,
    },
    size: {
        type: String as PropType<ButtonSize>,
        default: undefined,
    },
    external: {
        type: Boolean,
        default: false,
    },
    /**
     * The page's click handler (`@click`, `@click.stop`). The host's link (Inertia's) replaces any `onClick` handed to it with
     * its own, so it is listened for on the anchor itself instead, in the same phase and after the host's own: stopping
     * propagation keeps the click from reaching a row around the link (the link is still followed).
     */
    onClick: {
        type: [Function, Array] as PropType<((event: MouseEvent) => unknown) | ((event: MouseEvent) => unknown)[]>,
        default: undefined,
    },
});

const runPageHandlers = (event: MouseEvent): void => runPageClickHandlers(props.onClick, event);

// The host app provides its SPA-navigation link (Inertia <Link>) at the root;
// the design system stays framework-agnostic and just renders whatever it gets
// (falling back to a plain <a> when rendered standalone). See design-system/lib/link.ts.
const LinkComponent = useDesignSystemLink();
</script>

<template>
    <Button asChild :variant="variant" :size="size">
        <a v-if="external" :href="href" target="_blank" rel="noopener noreferrer" :onClickCapture="runPageHandlers"><slot /></a>
        <component :is="LinkComponent" v-else :href="href" :onClickCapture="runPageHandlers"><slot /></component>
    </Button>
</template>
