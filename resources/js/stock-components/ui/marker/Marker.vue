<script lang="ts" setup>
import type { PrimitiveProps } from 'reka-ui';
import type { HTMLAttributes } from 'vue';
import type { MarkerVariants } from '.';
import { Primitive } from 'reka-ui';
import { cn } from '@/stock-components/lib/cn';
import { markerVariants } from '.';

interface Props extends PrimitiveProps {
    variant?: MarkerVariants['variant'];
    class?: HTMLAttributes['class'];
}

const props = withDefaults(defineProps<Props>(), {
    as: 'div',
});
</script>

<template>
    <Primitive data-slot="marker" :data-variant="variant" :as="as" :asChild="asChild" :class="cn(markerVariants({ variant }), props.class)">
        <slot />
    </Primitive>
</template>
