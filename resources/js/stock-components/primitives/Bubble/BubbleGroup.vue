<script lang="ts" setup>
/**
 * Canonical BubbleGroup — groups consecutive bubbles from one sender with
 * tighter spacing than a normal message stack.
 *
 * Thin wrap of the vendored `ui/bubble` base: purely structural (`flex
 * min-w-0 flex-col gap-2`), no semantic-token reskin needed. Still wrapped here
 * (rather than re-exported directly) so app code only ever imports from the
 * design-system layer, never `Components/ui/` (ARCHITECTURE.md §3).
 *
 * @see resources/design-system/DESIGN.md
 */
import type { PrimitiveProps } from 'reka-ui';
import type { HTMLAttributes } from 'vue';
import { BubbleGroup as UiBubbleGroup } from '@/stock-components/ui/bubble';

interface Props extends PrimitiveProps {
    class?: HTMLAttributes['class'];
}

const props = withDefaults(defineProps<Props>(), {
    as: 'div',
});
</script>

<template>
    <UiBubbleGroup :as="as" :asChild="asChild" :class="props.class">
        <slot />
    </UiBubbleGroup>
</template>
