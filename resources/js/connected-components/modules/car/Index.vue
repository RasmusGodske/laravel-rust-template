<script setup lang="ts">
import { useComponentEnvironment } from '@/stock-components/lib/componentEnvironment';
import { router, useForm } from '@inertiajs/vue3';
import { ref, watch } from 'vue';
import AppLayout from '@/connected-components/modules/web_shell/modules/app/components/AppLayout.vue';
import { CarIndexPurePage } from '@/domain-components/modules/car/pages/CarIndexPurePage';
import { show, store } from '@/domain-components/modules/car/generated/actions/handlers/web';
import type { CarFormValues, CarIndex } from '@/domain-components/modules/car/generated/pages';

const environment = useComponentEnvironment();
const props = defineProps<CarIndex>();
// A list page's own header says its name, so the top bar says nothing: no trail above it, no second title.
defineOptions({
    layout: (props: CarIndex) => [
        AppLayout,
        { title: props.breadcrumbs.at(-1)?.label ?? '', breadcrumbs: [], titleInBar: false },
    ],
});

const creating = ref(false);
const form = useForm<CarFormValues>({ name: '', make: '', model_year: '' });
// What the server refused last time is not shown again when the dialog is opened anew.
watch(creating, (open) => {
    if (open) form.clearErrors();
});
function create(values: CarFormValues) {
    form.name = values.name;
    form.make = values.make;
    form.model_year = values.model_year;
    // A refusal stays at the field with the dialog open; a car that is saved takes the person to it.
    form.post(store().url, { onSuccess: () => (creating.value = false) });
}
</script>

<template>
    <CarIndexPurePage
        v-bind="props"
        v-model:creating="creating"
        :component-environment="environment"
        :errors="form.errors"
        :processing="form.processing"
        @submit="create"
        @open="(id) => router.visit(show(id))"
    />
</template>
