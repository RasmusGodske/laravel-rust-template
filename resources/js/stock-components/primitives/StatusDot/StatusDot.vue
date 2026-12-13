<script setup lang="ts">
/**
 * Canonical StatusDot primitive — a small solid-color status indicator.
 *
 * Props-in / nothing-out; zero business knowledge. Renders an `inline-block`
 * circle on the dedicated status-dot scale. Axes:
 *
 * - `intent`: neutral | success | warning | destructive | info | brand
 * - `size`: sm (size-2, default) | md (size-2.5)
 * - `pulse`: animate the dot (for "active / in-progress" states)
 *
 * Decorative by default (`aria-hidden="true"`) since a dot almost always sits
 * beside a text label that already conveys the status. To make a standalone dot
 * meaningful, override via attrs: `aria-hidden="false" role="status"
 * aria-label="Online"` — `$attrs` falls through and wins over the default.
 *
 * Class strings live in the framework-neutral `statusdot.styles.ts`
 * . `class` falls through via
 * $attrs — callers can add spacing/positioning without breaking encapsulation.
 */
import type { HTMLAttributes, PropType } from 'vue';
import { cn } from '@/stock-components/lib/cn';
import {
    statusDotBase,
    statusDotIntentClasses,
    statusDotPulse,
    statusDotSizeClasses,
    type StatusDotIntent,
    type StatusDotSize,
} from './statusdot.styles';

export type { StatusDotIntent, StatusDotSize } from './statusdot.styles';

defineOptions({ inheritAttrs: false });

const props = defineProps({
    intent: {
        type: String as PropType<StatusDotIntent>,
        default: 'neutral',
    },
    size: {
        type: String as PropType<StatusDotSize>,
        default: 'sm',
    },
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
    <span
        aria-hidden="true"
        v-bind="$attrs"
        :class="cn(statusDotBase, statusDotIntentClasses[intent], statusDotSizeClasses[size], pulse && statusDotPulse, props.class)"
    />
</template>
