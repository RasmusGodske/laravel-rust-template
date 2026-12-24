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
import { reactive } from 'vue';
import { Button } from '@/stock-components/primitives/Button';
import { TextInput } from '@/stock-components/primitives/TextInput';
import { FormField } from '@/stock-components/patterns/FormField';
import { PageHeader } from '@/stock-components/patterns/PageHeader';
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
    cancel: [];
}>();

const values = reactive<CarFormValues>({ ...props.values });
</script>

<template>
    <section class="flex max-w-xl flex-col gap-6">
        <PageHeader :title="car_id === null ? t('car-form-new-car') : t('car-form-edit-car')" />
        <form class="flex flex-col gap-4" @submit.prevent="emit('submit', { ...values })">
            <FormField :label="t('car-form-name')" :error="errors.name" required>
                <TextInput v-model="values.name" />
            </FormField>
            <FormField :label="t('car-form-make')" :error="errors.make" required>
                <TextInput v-model="values.make" />
            </FormField>
            <FormField :label="t('car-form-model-year')" :error="errors.model_year" required>
                <TextInput v-model="values.model_year" />
            </FormField>
            <div class="flex gap-2">
                <Button type="submit" :loading="processing">{{
                    car_id === null ? t('car-form-create') : t('car-form-save')
                }}</Button>
                <Button variant="outline" @click="emit('cancel')">{{ t('car-form-cancel') }}</Button>
            </div>
        </form>
    </section>
</template>
