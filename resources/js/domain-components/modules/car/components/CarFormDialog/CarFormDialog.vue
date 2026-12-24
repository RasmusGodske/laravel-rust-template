<!--
Purpose: Make or change one car, in a dialog opened from the list or from the car's page.
Who: a person who looks after the fleet.
Job: save one car.
Reasons, in order:
  1. Say what the car is: its name, make and model year.
  2. Finish: "Create car" for a new one, "Save" for a change.
Not here: the list of cars and the car's own page (the dialog opens over them).
UX decisions: form-placement.small, new-thing-wording.made-now, action-feedback.failed, action-feedback.worked
-->
<script setup lang="ts">
import { reactive, watch } from 'vue';
import { Button } from '@/stock-components/primitives/Button';
import { TextInput } from '@/stock-components/primitives/TextInput';
import { FormDialog } from '@/stock-components/patterns/FormDialog';
import { FormField } from '@/stock-components/patterns/FormField';
import type { ComponentEnvironment } from '@/stock-components/lib/componentEnvironment';
import type { CarFormValues } from '../../generated/pages';

import { useTranslate } from '@/domain-components/modules/car/generated/translations';

const props = withDefaults(
    defineProps<{
        /** A new car, or a change to this one. */
        mode: 'create' | 'edit';
        /** What the fields start with each time the dialog opens. */
        values: CarFormValues;
        /** What the server refused, by field: shown at the field and kept until it is put right. */
        errors?: Partial<Record<keyof CarFormValues, string>>;
        processing?: boolean;
        componentEnvironment: ComponentEnvironment;
    }>(),
    { errors: () => ({}), processing: false },
);
const t = useTranslate(() => props.componentEnvironment);

const emit = defineEmits<{ submit: [values: CarFormValues] }>();
const open = defineModel<boolean>({ default: false });

const fields = reactive<CarFormValues>({ ...props.values });
watch(open, (isOpen) => {
    if (isOpen) Object.assign(fields, props.values);
});
</script>

<template>
    <FormDialog
        v-model="open"
        ux-decision="form-placement.small"
        :title="mode === 'create' ? t('car-form-create') : t('car-form-edit-car')"
        :component-environment="componentEnvironment"
    >
        <form id="car-form-dialog" class="flex flex-col gap-4" @submit.prevent="emit('submit', { ...fields })">
            <FormField :label="t('car-form-name')" :error="errors.name" required>
                <TextInput v-model="fields.name" />
            </FormField>
            <FormField :label="t('car-form-make')" :error="errors.make" required>
                <TextInput v-model="fields.make" />
            </FormField>
            <FormField :label="t('car-form-model-year')" :error="errors.model_year" required>
                <TextInput v-model="fields.model_year" />
            </FormField>
        </form>
        <template #footer>
            <Button type="submit" form="car-form-dialog" :loading="processing">{{
                mode === 'create' ? t('car-form-create') : t('car-form-save')
            }}</Button>
        </template>
    </FormDialog>
</template>
