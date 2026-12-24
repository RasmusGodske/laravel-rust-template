<!--
Purpose: One car
Who: a person who looks after the fleet, reading about one car.
Job: read a car and, if it is wrong, change it.
Reasons, in order:
  1. Read what the car is (make and model year).
  2. Edit it, where the person may.
Not here: the other cars (the trail above leads back to the list).
UX decisions: form-placement.small, action-feedback.worked, action-feedback.failed, page-actions-placement.main, unavailable-display.blocked-now, record-sections-display.little-to-show
-->
<script setup lang="ts">
import { Button } from '@/stock-components/primitives/Button';
import { PageHeader } from '@/stock-components/patterns/PageHeader';
import type { ComponentEnvironment } from '@/stock-components/lib/componentEnvironment';
import { CarFormDialog } from '../../components/CarFormDialog';
import type { CarFormValues, CarShow } from '../../generated/pages';

import { useTranslate } from '@/domain-components/modules/car/generated/translations';

const props = withDefaults(
    defineProps<
        CarShow & {
            /** What the server refused when the car was changed, by field. */
            errors?: Partial<Record<keyof CarFormValues, string>>;
            processing?: boolean;
            componentEnvironment: ComponentEnvironment;
        }
    >(),
    { errors: () => ({}), processing: false },
);
const t = useTranslate(() => props.componentEnvironment);

const emit = defineEmits<{ update: [values: CarFormValues] }>();

/** The dialog that changes the car is open (the connected page closes it when the car is saved). */
const editing = defineModel<boolean>('editing', { default: false });
</script>

<template>
    <section class="@container flex flex-col gap-6">
        <PageHeader :title="car.name" :description="`${car.make}, ${car.model_year}`">
            <template #actions>
                <!-- A refusal about this car shows the control disabled, with the reason as its tooltip. -->
                <Button
                    :disabled="update_check.refusal !== null"
                    :title="update_check.refusal?.message"
                    @click="editing = true"
                    >{{ t('car-show-edit') }}</Button
                >
            </template>
        </PageHeader>
        <!-- On a phone a tooltip cannot be read, so the reason is also written under the page's name. -->
        <p v-if="update_check.refusal !== null" class="text-sm text-muted-foreground @md:hidden">
            {{ update_check.refusal.message }}
        </p>
        <dl class="grid grid-cols-[max-content_1fr] gap-x-6 gap-y-2 text-sm">
            <dt class="text-muted-foreground">{{ t('car-show-make') }}</dt>
            <dd class="text-foreground">{{ car.make }}</dd>
            <dt class="text-muted-foreground">{{ t('car-show-model-year') }}</dt>
            <dd class="text-foreground">{{ car.model_year }}</dd>
        </dl>
        <CarFormDialog
            v-model="editing"
            mode="edit"
            :values="{ name: car.name, make: car.make, model_year: String(car.model_year) }"
            :errors="errors"
            :processing="processing"
            :component-environment="componentEnvironment"
            @submit="(values) => emit('update', values)"
        />
    </section>
</template>
