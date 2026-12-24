<script setup lang="ts">
import { useComponentEnvironment } from '@/stock-components/lib/componentEnvironment';
import { router } from '@inertiajs/vue3';
import AppLayout from '@/connected-components/modules/web_shell/modules/app/components/AppLayout.vue';
import { CarShowPurePage } from '@/domain-components/modules/car/pages/CarShowPurePage';
import { edit } from '@/domain-components/modules/car/generated/actions/handlers/web';
import type { CarShow } from '@/domain-components/modules/car/generated/pages';

const environment = useComponentEnvironment();
const props = defineProps<CarShow>();
defineOptions({
    layout: (props: CarShow) => [
        AppLayout,
        { title: props.car.name, breadcrumbs: props.breadcrumbs, titleInBar: false },
    ],
});
</script>

<template>
    <CarShowPurePage v-bind="props" :component-environment="environment" @edit="(id) => router.visit(edit(id))" />
</template>
