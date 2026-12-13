<script lang="ts" setup>
/**
 * Canonical Marker primitive — an inline status line, system note, bordered
 * row, or labeled separator inside a conversation ("Today", "AI is
 * thinking…", "Message failed", "New messages below"). Owns `variant` (look)
 * and the optional `streaming` shimmer for in-progress AI states. Knows
 * nothing about what text to show or when to show it — that's the caller's
 * (feature's) job; Marker only renders and animates. Used by
 * `Message`/`ChatMessage` for the `system` role and for AI streaming states.
 *
 * Wraps the vendored `ui/marker` base (reka-ui `Primitive`, `as`/`as-child`
 * polymorphism, `data-slot`/`data-variant` attributes) and reskins its class
 * output onto the semantic tokens — see `marker.styles.ts` for the full
 * variant → token mapping (type scale: text-xs, not upstream's text-sm) and
 * the streaming shimmer.
 *
 * `role` (e.g. `"status"` for live regions) is intentionally NOT a declared
 * prop — it falls through to the underlying element automatically via Vue's
 * attrs fallthrough, same as Bubble's `role` handling.
 */
import type { PrimitiveProps } from 'reka-ui';
import type { HTMLAttributes } from 'vue';
import { Marker as UiMarker } from '@/stock-components/ui/marker';
import { cn } from '@/stock-components/lib/cn';
import { markerVariants, type MarkerVariant } from './marker.styles';

/** @public — consumed by downstream sprint tasks (Message, ChatMessage) once built */
export type { MarkerVariant } from './marker.styles';

interface Props extends PrimitiveProps {
    variant?: MarkerVariant;
    /** Animated shimmer text treatment for in-progress AI states ("Thinking…"). Respects prefers-reduced-motion. */
    streaming?: boolean;
    class?: HTMLAttributes['class'];
}

const props = withDefaults(defineProps<Props>(), {
    variant: 'default',
    streaming: false,
    as: 'div',
});
</script>

<template>
    <UiMarker
        :as="as"
        :asChild="asChild"
        :variant="variant"
        :data-streaming="streaming"
        :class="cn(markerVariants({ variant, streaming }), props.class)"
    >
        <slot />
    </UiMarker>
</template>
