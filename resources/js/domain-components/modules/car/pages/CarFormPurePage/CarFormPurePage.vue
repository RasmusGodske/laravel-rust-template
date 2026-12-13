<script setup lang="ts">
import { reactive } from 'vue';
import { Button } from '@/stock-components/primitives/Button';
import { TextInput } from '@/stock-components/primitives/TextInput';
import { FormField } from '@/stock-components/patterns/FormField';
import { PageHeader } from '@/stock-components/patterns/PageHeader';
import type { ComponentEnvironment } from '@/stock-components/lib/componentEnvironment';
import type { CarForm, CarFormValues } from '../../generated/pages';

const props = defineProps<
    CarForm & {
        errors: Partial<Record<keyof CarFormValues, string>>;
        processing: boolean;
        componentEnvironment: ComponentEnvironment;
    }
>();

const emit = defineEmits<{
    submit: [values: CarFormValues];
    cancel: [];
}>();

const values = reactive<CarFormValues>({ ...props.values });
</script>

<template>
    <section class="flex max-w-xl flex-col gap-6">
        <PageHeader :title="car_id === null ? 'New car' : 'Edit car'" />
        <form class="flex flex-col gap-4" @submit.prevent="emit('submit', { ...values })">
            <FormField label="Name" :error="errors.name" required>
                <TextInput v-model="values.name" />
            </FormField>
            <FormField label="Make" :error="errors.make" required>
                <TextInput v-model="values.make" />
            </FormField>
            <FormField label="Model year" :error="errors.model_year" required>
                <TextInput v-model="values.model_year" />
            </FormField>
            <div class="flex gap-2">
                <Button type="submit" :loading="processing">Save</Button>
                <Button variant="outline" @click="emit('cancel')">Cancel</Button>
            </div>
        </form>
    </section>
</template>
