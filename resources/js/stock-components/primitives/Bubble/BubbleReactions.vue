<script lang="ts" setup>
/**
 * Canonical BubbleReactions — a pure positioning/row container for a bubble's
 * reaction chips. Owns the overlap/`side`/`align` layout only; renders
 * whatever is passed into its default slot. It does NOT own the chip itself
 * or the emoji resolver — that's `ReactionChip`, built and slotted in by
 * `ChatMessage` (a separate task). This component never renders a real chip.
 *
 * Wraps the vendored `ui/bubble` base. Structural positioning only — no
 * semantic-token reskin needed (`bg-muted`/`ring-card` are already
 * semantic tokens) — see `bubble.styles.ts`.
 */
import type { PrimitiveProps } from 'reka-ui';
import type { HTMLAttributes } from 'vue';
import { BubbleReactions as UiBubbleReactions } from '@/stock-components/ui/bubble';
import { cn } from '@/stock-components/lib/cn';
import { bubbleReactionsVariants, type BubbleReactionsAlign, type BubbleReactionsSide } from './bubble.styles';

/** @public — consumed by downstream sprint tasks (Message, ChatMessage) once built */
export type { BubbleReactionsAlign, BubbleReactionsSide } from './bubble.styles';

interface Props extends PrimitiveProps {
    side?: BubbleReactionsSide;
    align?: BubbleReactionsAlign;
    class?: HTMLAttributes['class'];
}

const props = withDefaults(defineProps<Props>(), {
    side: 'bottom',
    align: 'end',
    as: 'div',
});
</script>

<template>
    <UiBubbleReactions :as="as" :asChild="asChild" :side="side" :align="align" :class="cn(bubbleReactionsVariants({ side, align }), props.class)">
        <slot />
    </UiBubbleReactions>
</template>
