<script setup lang="ts">
import type { HTMLAttributes } from 'vue';
import { cn } from '@/stock-components/lib/cn';

interface Props {
    class?: HTMLAttributes['class'];
}

const props = defineProps<Props>();
</script>

<template>
    <span data-slot="marker-icon" aria-hidden="true" :class="cn('size-4 [&_svg:not([class*=\'size-\'])]:size-4', props.class)">
        <slot />
    </span>
</template>
