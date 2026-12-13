<script setup lang="ts">
import { useComponentEnvironment } from '@/stock-components/lib/componentEnvironment';
import { router, useForm } from '@inertiajs/vue3';
import AppLayout from '@/connected-components/modules/web_shell/modules/app/components/AppLayout.vue';
import { CarFormPurePage } from '@/domain-components/modules/car/pages/CarFormPurePage';
import { index, store, update } from '@/domain-components/modules/car/generated/actions/handlers/web';
import type { CarForm, CarFormValues } from '@/domain-components/modules/car/generated/pages';

const environment = useComponentEnvironment();
const props = defineProps<CarForm>();
const form = useForm<CarFormValues>({ ...props.values });

function submit(values: CarFormValues) {
    form.name = values.name;
    form.make = values.make;
    form.model_year = values.model_year;
    form.submit(props.car_id === null ? store() : update(props.car_id));
}
defineOptions({
    layout: (props: CarForm) => [
        AppLayout,
        { title: props.car_id === null ? 'New car' : 'Edit car', breadcrumbs: props.breadcrumbs },
    ],
});
</script>

<template>
    <CarFormPurePage
        v-bind="props"
        :component-environment="environment"
        :errors="form.errors"
        :processing="form.processing"
        @submit="submit"
        @cancel="router.visit(index())"
    />
</template>
