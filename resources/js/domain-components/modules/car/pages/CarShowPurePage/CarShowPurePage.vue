<!--
Purpose: One car
Who: a person who looks after the fleet, reading about one car.
Job: read a car and, if it is wrong, change it.
Reasons, in order:
  1. Read what the car is (make and model year).
  2. Edit it, where the person may.
Not here: the other cars (the trail above leads back to the list).
-->
<script setup lang="ts">
import { Button } from '@/stock-components/primitives/Button';
import { PageHeader } from '@/stock-components/patterns/PageHeader';
import type { ComponentEnvironment } from '@/stock-components/lib/componentEnvironment';
import type { CarShow } from '../../generated/pages';

import { useTranslate } from '@/domain-components/modules/car/generated/translations';

const props = defineProps<CarShow & { componentEnvironment: ComponentEnvironment }>();
const t = useTranslate(() => props.componentEnvironment);

const emit = defineEmits<{ edit: [id: string] }>();
</script>

<template>
    <section class="flex flex-col gap-6">
        <PageHeader :title="car.name" :description="`${car.make}, ${car.model_year}`">
            <template #actions>
                <!-- A refusal about this car shows the control disabled, with the reason as its tooltip. -->
                <Button
                    :disabled="update_check.refusal !== null"
                    :title="update_check.refusal?.message"
                    @click="emit('edit', car.id)"
                    >{{ t('car-show-edit') }}</Button
                >
            </template>
        </PageHeader>
        <dl class="grid grid-cols-[max-content_1fr] gap-x-6 gap-y-2 text-sm">
            <dt class="text-muted-foreground">{{ t('car-show-make') }}</dt>
            <dd class="text-foreground">{{ car.make }}</dd>
            <dt class="text-muted-foreground">{{ t('car-show-model-year') }}</dt>
            <dd class="text-foreground">{{ car.model_year }}</dd>
        </dl>
    </section>
</template>
