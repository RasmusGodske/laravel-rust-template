<script setup lang="ts">
/**
 * Canonical Separator primitive — a thin divider line.
 *
 * Props-in / nothing-out; zero business knowledge. Renders a 1px line in the
 * border token, spanning the full width (`horizontal`) or full height
 * (`vertical`) of its container.
 *
 * - `orientation`: horizontal (default) | vertical
 * - `decorative`: when true (default) the line is purely visual (`role="none"`);
 *   set false to expose it as a semantic `separator` to assistive tech.
 *
 * Class strings live in the framework-neutral `separator.styles.ts`
 * . `class` falls through via
 * $attrs.
 */
import type { HTMLAttributes, PropType } from 'vue';
import { cn } from '@/stock-components/lib/cn';
import { separatorBase, separatorOrientationClasses, type SeparatorOrientation } from './separator.styles';

export type { SeparatorOrientation } from './separator.styles';

defineOptions({ inheritAttrs: false });

const props = defineProps({
    orientation: {
        type: String as PropType<SeparatorOrientation>,
        default: 'horizontal',
    },
    decorative: {
        type: Boolean,
        default: true,
    },
    class: {
        type: [String, Array, Object] as PropType<HTMLAttributes['class']>,
        default: undefined,
    },
});
</script>

<template>
    <div
        :role="decorative ? 'none' : 'separator'"
        :aria-orientation="!decorative && orientation === 'vertical' ? 'vertical' : undefined"
        v-bind="$attrs"
        :class="cn(separatorBase, separatorOrientationClasses[orientation], props.class)"
    />
</template>
