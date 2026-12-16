<script setup lang="ts">
import { directionalIcon } from '@/stock-components/lib/directionalIcon';
import { ChevronRight } from 'lucide-vue-next';
import { MenuSubTrigger as SdkMenuSubTrigger } from '@ui-sdk/vue/menu';
import { menuSubTriggerClass, menuSubTriggerChevronClass } from './menuStyles';

const props = defineProps({
    disabled: {
        type: Boolean,
        default: false,
    },
    inset: {
        type: Boolean,
        default: false,
    },
});
</script>

<template>
    <SdkMenuSubTrigger :data-inset="props.inset ? '' : undefined" :disabled="props.disabled" :class="menuSubTriggerClass">
        <slot />
        <ChevronRight aria-hidden="true" :class="[directionalIcon, menuSubTriggerChevronClass]" />
    </SdkMenuSubTrigger>
</template>
