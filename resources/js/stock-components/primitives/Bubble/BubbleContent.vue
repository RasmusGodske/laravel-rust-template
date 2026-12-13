<script lang="ts" setup>
/**
 * Canonical BubbleContent — the content wrapper inside a `Bubble`. Polymorphic
 * via `as`/`as-child` (renders a real `<button>`/`<a>` for interactive
 * bubbles). Picks up its color from the parent `Bubble`'s variant via the
 * `data-slot=bubble-content` child selector — it has no variant prop of its
 * own.
 *
 * Wraps the vendored `ui/bubble` base; overrides `rounded-3xl` → `rounded-lg`
 * and the focus ring to ours DESIGN.md conventions — see `bubble.styles.ts`.
 *
 * @see resources/design-system/DESIGN.md
 */
import type { PrimitiveProps } from 'reka-ui';
import type { HTMLAttributes } from 'vue';
import { BubbleContent as UiBubbleContent } from '@/stock-components/ui/bubble';
import { cn } from '@/stock-components/lib/cn';
import { bubbleContentBase } from './bubble.styles';

interface Props extends PrimitiveProps {
    class?: HTMLAttributes['class'];
}

const props = withDefaults(defineProps<Props>(), {
    as: 'div',
});
</script>

<template>
    <UiBubbleContent :as="as" :asChild="asChild" :class="cn(bubbleContentBase, props.class)">
        <slot />
    </UiBubbleContent>
</template>
