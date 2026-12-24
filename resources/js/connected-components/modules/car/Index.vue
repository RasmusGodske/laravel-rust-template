<script setup lang="ts">
import { useComponentEnvironment } from '@/stock-components/lib/componentEnvironment';
import { router } from '@inertiajs/vue3';
import AppLayout from '@/connected-components/modules/web_shell/modules/app/components/AppLayout.vue';
import { CarIndexPurePage } from '@/domain-components/modules/car/pages/CarIndexPurePage';
import { create, show } from '@/domain-components/modules/car/generated/actions/handlers/web';
import type { CarIndex } from '@/domain-components/modules/car/generated/pages';

const environment = useComponentEnvironment();
const props = defineProps<CarIndex>();
// A list page's own header says its name, so the top bar says nothing: no trail above it, no second title.
defineOptions({
    layout: (props: CarIndex) => [
        AppLayout,
        { title: props.breadcrumbs.at(-1)?.label ?? '', breadcrumbs: [], titleInBar: false },
    ],
});
</script>

<template>
    <CarIndexPurePage
        v-bind="props"
        :component-environment="environment"
        @create="router.visit(create())"
        @open="(id) => router.visit(show(id))"
    />
</template>
