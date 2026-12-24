<!--
Purpose: Car
Who: a person who adds a car to the fleet, or corrects one.
Job: save one car.
Reasons, in order:
  1. Say what the car is: its name, make and model year.
  2. Save it.
Not here: the list of cars (the trail above leads back to it).
-->
<script setup lang="ts">
import { Car } from 'lucide-vue-next';
import { reactive } from 'vue';
import { TextInput } from '@/stock-components/primitives/TextInput';
import { FormField } from '@/stock-components/patterns/FormField';
import { FormPanel } from '@/stock-components/patterns/FormPanel';
import { IndexFrame } from '@/stock-components/patterns/IndexFrame';
import type { ComponentEnvironment } from '@/stock-components/lib/componentEnvironment';
import type { CarForm, CarFormValues } from '../../generated/pages';

import { useTranslate } from '@/domain-components/modules/car/generated/translations';

const props = defineProps<
    CarForm & {
        errors: Partial<Record<keyof CarFormValues, string>>;
        processing: boolean;
        componentEnvironment: ComponentEnvironment;
    }
>();
const t = useTranslate(() => props.componentEnvironment);

const emit = defineEmits<{
    submit: [values: CarFormValues];
}>();

const values = reactive<CarFormValues>({ ...props.values });
</script>

<template>
    <IndexFrame
        :title="car_id === null ? t('car-form-new-car') : t('car-form-edit-car')"
        :description="t('car-form-description')"
    >
        <template #icon><Car class="size-5" /></template>
        <FormPanel :submit-label="t('car-form-save')" :processing="processing" @submit="emit('submit', { ...values })">
            <FormField :label="t('car-form-name')" :hint="t('car-form-name-hint')" :error="errors.name" required>
                <TextInput v-model="values.name" />
            </FormField>
            <FormField :label="t('car-form-make')" :hint="t('car-form-make-hint')" :error="errors.make" required>
                <TextInput v-model="values.make" />
            </FormField>
            <FormField
                :label="t('car-form-model-year')"
                :hint="t('car-form-model-year-hint')"
                :error="errors.model_year"
                required
            >
                <TextInput v-model="values.model_year" />
            </FormField>
        </FormPanel>
    </IndexFrame>
</template>
