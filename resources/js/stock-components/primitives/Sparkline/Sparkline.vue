<script setup lang="ts">
/**
 * Canonical Sparkline primitive — a small trend line with a soft area fill.
 *
 * Props-in / nothing-out; zero business knowledge. Draws a list of numbers
 * (oldest first) next to a figure that already states the value, so it is
 * decorative by default.
 *
 * - `values`: the series, oldest first. An empty list renders nothing; a flat,
 *   all-zero or single-value series draws a flat line at the baseline.
 * - `intent`: neutral | success | warning | destructive | info | brand (default brand)
 * - `height`: drawing height in px (default 28). Width fills the container.
 *
 * `aria-hidden="true"` by default. For a standalone use, override via attrs:
 * `aria-hidden="false" role="img" aria-label="Revenue, last 12 weeks"`.
 *
 * Geometry lives in the pure `sparkline.path.ts`; class strings in
 * `sparkline.styles.ts`. `class` falls through via $attrs.
 */
import { computed } from 'vue';
import type { HTMLAttributes, PropType } from 'vue';
import { cn } from '@/stock-components/lib/cn';
import { SPARKLINE_WIDTH, sparklinePaths } from './sparkline.path';
import {
    sparklineArea,
    sparklineAreaIntentClasses,
    sparklineBase,
    sparklineLine,
    sparklineLineIntentClasses,
    type SparklineIntent,
} from './sparkline.styles';

export type { SparklineIntent } from './sparkline.styles';

defineOptions({ inheritAttrs: false });

const props = defineProps({
    values: {
        type: Array as PropType<number[]>,
        required: true,
    },
    intent: {
        type: String as PropType<SparklineIntent>,
        default: 'brand',
    },
    height: {
        type: Number,
        default: 28,
    },
    class: {
        type: [String, Array, Object] as PropType<HTMLAttributes['class']>,
        default: undefined,
    },
});

const paths = computed(() => sparklinePaths(props.values, props.height));
</script>

<template>
    <svg
        v-if="paths"
        aria-hidden="true"
        v-bind="$attrs"
        :viewBox="`0 0 ${SPARKLINE_WIDTH} ${height}`"
        preserveAspectRatio="none"
        :height="height"
        :class="cn(sparklineBase, props.class)"
    >
        <path :d="paths.area" :class="cn(sparklineArea, sparklineAreaIntentClasses[intent])" />
        <path :d="paths.line" :class="cn(sparklineLine, sparklineLineIntentClasses[intent])" />
    </svg>
</template>
