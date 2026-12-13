<script setup lang="ts">
/**
 * Canonical Skeleton primitive — an animated loading placeholder.
 *
 * Props-in / nothing-out; zero business knowledge. Has no intrinsic size —
 * callers set width/height/shape via `class` (e.g. `h-4 w-48` for a text line,
 * `size-10 rounded-full` for an avatar). Always decorative (`aria-hidden`), so
 * the placeholder adds no noise to the accessibility tree while content loads.
 *
 * Class strings live in the framework-neutral `skeleton.styles.ts`
 * . `class` falls through via
 * $attrs.
 */
import type { HTMLAttributes, PropType } from 'vue';
import { cn } from '@/stock-components/lib/cn';
import { skeletonBase } from './skeleton.styles';

defineOptions({ inheritAttrs: false });

const props = defineProps({
    class: {
        type: [String, Array, Object] as PropType<HTMLAttributes['class']>,
        default: undefined,
    },
});
</script>

<template>
    <div aria-hidden="true" v-bind="$attrs" :class="cn(skeletonBase, props.class)" />
</template>
