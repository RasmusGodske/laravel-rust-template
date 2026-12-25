<script setup lang="ts">
import { useComponentEnvironment } from '@/stock-components/lib/componentEnvironment';
import { useForm } from '@inertiajs/vue3';
import { ref } from 'vue';
import AppLayout from '@/connected-components/modules/web_shell/modules/app/components/AppLayout.vue';
import { CarShowPurePage } from '@/domain-components/modules/car/pages/CarShowPurePage';
import { update } from '@/domain-components/modules/car/generated/actions/handlers/web';
import type { CarFormValues, CarShow } from '@/domain-components/modules/car/generated/pages';

const environment = useComponentEnvironment();
const props = defineProps<CarShow>();
defineOptions({
    layout: (props: CarShow) => [
        AppLayout,
        { title: props.car.name, breadcrumbs: props.breadcrumbs, titleInBar: false },
    ],
});

const editing = ref(false);
const form = useForm<CarFormValues>({ name: '', make: '', model_year: '' });
function save(values: CarFormValues) {
    form.name = values.name;
    form.make = values.make;
    form.model_year = values.model_year;
    form.put(update(props.car.id).url, { onSuccess: () => (editing.value = false) });
}
</script>

<template>
    <CarShowPurePage
        v-bind="props"
        v-model:editing="editing"
        :component-environment="environment"
        :errors="form.errors"
        :processing="form.processing"
        @update="save"
    />
</template>
