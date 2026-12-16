<script setup lang="ts">
import { useComponentEnvironment } from '@/stock-components/lib/componentEnvironment';
import MobileLayout from '@/connected-components/modules/web_shell/modules/mobile/components/MobileLayout.vue';
import { CarMobileIndexPurePage } from '@/domain-components/modules/car/pages/CarMobileIndexPurePage';
import type { CarMobileIndex } from '@/domain-components/modules/car/generated/pages';

const environment = useComponentEnvironment();
const props = defineProps<CarMobileIndex>();

defineOptions({ layout: (props: CarMobileIndex) => [MobileLayout, { title: props.breadcrumbs.at(-1)?.label ?? '' }] });
</script>

<template>
    <CarMobileIndexPurePage v-bind="props" :component-environment="environment" />
</template>
