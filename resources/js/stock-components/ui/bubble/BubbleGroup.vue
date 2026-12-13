<script setup lang="ts">
import type { PrimitiveProps } from 'reka-ui';
import type { HTMLAttributes } from 'vue';
import { Primitive } from 'reka-ui';
import { cn } from '@/stock-components/lib/cn';

interface Props extends PrimitiveProps {
    class?: HTMLAttributes['class'];
}

const props = withDefaults(defineProps<Props>(), {
    as: 'div',
});
</script>

<template>
    <Primitive data-slot="bubble-group" :as="as" :asChild="asChild" :class="cn('flex min-w-0 flex-col gap-2', props.class)">
        <slot />
    </Primitive>
</template>
