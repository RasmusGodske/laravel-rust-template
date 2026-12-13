<script setup lang="ts">
/**
 * Canonical ProgressBar primitive — a determinate progress indicator.
 *
 * Props-in / nothing-out; zero business knowledge. A muted track with a colored
 * fill whose width is `value / max`. Distinct from the animated
 * `App/ProgressBar` — this is the plain design-system primitive.
 *
 * - `value` / `max`: the progress (fill is clamped to 0–100%)
 * - `intent`: neutral | success | warning | destructive | info | brand
 * - `size`: sm (h-1.5) | md (h-2.5, default)
 *
 * Class strings live in the framework-neutral `progressbar.styles.ts`
 * . `class` falls through via
 * $attrs.
 */
import { computed } from 'vue';
import type { HTMLAttributes, PropType } from 'vue';
import { cn } from '@/stock-components/lib/cn';
import {
    progressBarFillBase,
    progressBarIntentClasses,
    progressBarSizeClasses,
    progressBarTrack,
    type ProgressBarIntent,
    type ProgressBarSize,
} from './progressbar.styles';

export type { ProgressBarIntent, ProgressBarSize } from './progressbar.styles';

defineOptions({ inheritAttrs: false });

const props = defineProps({
    value: {
        type: Number,
        default: 0,
    },
    max: {
        type: Number,
        default: 100,
    },
    intent: {
        type: String as PropType<ProgressBarIntent>,
        default: 'brand',
    },
    size: {
        type: String as PropType<ProgressBarSize>,
        default: 'md',
    },
    class: {
        type: [String, Array, Object] as PropType<HTMLAttributes['class']>,
        default: undefined,
    },
});

const pct = computed(() => {
    if (props.max <= 0) {
        return 0;
    }
    return Math.max(0, Math.min(100, (props.value / props.max) * 100));
});
</script>

<template>
    <div
        role="progressbar"
        :aria-valuenow="value"
        :aria-valuemin="0"
        :aria-valuemax="max"
        v-bind="$attrs"
        :class="cn(progressBarTrack, progressBarSizeClasses[size], props.class)"
    >
        <div :class="cn(progressBarFillBase, progressBarIntentClasses[intent])" :style="{ width: `${pct}%` }" />
    </div>
</template>
