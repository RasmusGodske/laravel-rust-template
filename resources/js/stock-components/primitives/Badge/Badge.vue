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
 * Class strings live in the framework-neutral `badge.styles.ts`
 * . `class` falls through via
 * $attrs — callers can add spacing/positioning without breaking encapsulation.
 */
import type { HTMLAttributes, PropType } from 'vue';
import { cn } from '@/stock-components/lib/cn';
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
    class: {
        type: [String, Array, Object] as PropType<HTMLAttributes['class']>,
        default: undefined,
    },
});
</script>

<template>
    <span v-bind="$attrs" :class="cn(badgeBase, badgeIntentClasses[intent][variant], props.class)">
        <slot />
    </span>
</template>
