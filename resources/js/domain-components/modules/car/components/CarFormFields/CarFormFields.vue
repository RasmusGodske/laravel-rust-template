<script setup lang="ts">
// The fields of a car: its name, make and model year, with what the server refused at each. One place for them, so the dialog that makes or changes a car and the
// page that did before cannot drift apart.
import { TextInput } from '@/stock-components/primitives/TextInput';
import { FormField } from '@/stock-components/patterns/FormField';
import type { ComponentEnvironment } from '@/stock-components/lib/componentEnvironment';
import type { CarFormValues } from '../../generated/pages';

import { useTranslate } from '@/domain-components/modules/car/generated/translations';

const props = withDefaults(
    defineProps<{
        errors?: Partial<Record<keyof CarFormValues, string>>;
        componentEnvironment: ComponentEnvironment;
    }>(),
    { errors: () => ({}) },
);
const t = useTranslate(() => props.componentEnvironment);
const values = defineModel<CarFormValues>({ required: true });
</script>

<template>
    <FormField :label="t('car-form-name')" :error="errors.name" required>
        <TextInput v-model="values.name" />
    </FormField>
    <FormField :label="t('car-form-make')" :error="errors.make" required>
        <TextInput v-model="values.make" />
    </FormField>
    <FormField :label="t('car-form-model-year')" :error="errors.model_year" required>
        <TextInput v-model="values.model_year" />
    </FormField>
</template>
