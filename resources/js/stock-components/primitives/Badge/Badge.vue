<script setup lang="ts">
/**
 * Canonical Badge primitive — status pill / intent label.
 *
 * Props-in / emits-out; zero business knowledge. Always renders as an
 * `inline-flex` pill. Two axes:
 *
 * - `intent`: neutral | success | warning | destructive | info | brand
 * - `variant`: subtle (default — softer surface, for most pill use) | solid
 *
 * A third prop, `dot`, puts a small solid dot of the badge's own intent before the words: a status that is a mark with
 * a word (Up to date, Failed), not a grey chip. `pulse` animates the dot for a state that is still going on.
 *
 * Class strings live in the framework-neutral `badge.styles.ts`
 * . `class` falls through via
 * $attrs — callers can add spacing/positioning without breaking encapsulation.
 */
import type { HTMLAttributes, PropType } from 'vue';
import { cn } from '@/stock-components/lib/cn';
import { StatusDot } from '@/stock-components/primitives/StatusDot';
import { badgeBase, badgeIntentClasses, type BadgeIntent, type BadgeVariant } from './badge.styles';

export type { BadgeIntent, BadgeVariant } from './badge.styles';

defineOptions({ inheritAttrs: false });

const props = defineProps({
    intent: {
        type: String as PropType<BadgeIntent>,
        default: 'neutral',
    },
    variant: {
        type: String as PropType<BadgeVariant>,
        default: 'subtle',
    },
    /** A solid dot of the badge's intent before the words. */
    dot: {
        type: Boolean,
        default: false,
    },
    /** With `dot`: animate it, for a state that is still going on. */
    pulse: {
        type: Boolean,
        default: false,
    },
    class: {
        type: [String, Array, Object] as PropType<HTMLAttributes['class']>,
        default: undefined,
    },
});
</script>

<template>
    <span v-bind="$attrs" :class="cn(badgeBase, badgeIntentClasses[intent][variant], props.class)">
        <StatusDot v-if="dot" :intent="intent" :pulse="pulse" class="me-1.5" />
        <slot />
    </span>
</template>
