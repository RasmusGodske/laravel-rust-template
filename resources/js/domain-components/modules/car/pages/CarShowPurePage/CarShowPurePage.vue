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
import { Car } from 'lucide-vue-next';
import { computed } from 'vue';
import { Button } from '@/stock-components/primitives/Button';
import { DetailPanel } from '@/stock-components/patterns/DetailPanel';
import { IndexFrame } from '@/stock-components/patterns/IndexFrame';
import type { ComponentEnvironment } from '@/stock-components/lib/componentEnvironment';
import type { CarShow } from '../../generated/pages';

import { useTranslate } from '@/domain-components/modules/car/generated/translations';

const props = defineProps<CarShow & { componentEnvironment: ComponentEnvironment }>();
const t = useTranslate(() => props.componentEnvironment);

const emit = defineEmits<{ edit: [id: string] }>();

const facts = computed(() => [
    { key: 'make', label: t('car-show-make'), value: props.car.make },
    { key: 'model_year', label: t('car-show-model-year'), value: String(props.car.model_year) },
]);
</script>

<template>
    <IndexFrame :title="car.name">
        <template #icon><Car class="size-5" /></template>
        <template #actions>
            <Button :disabled="update_check.refusal !== null" @click="emit('edit', car.id)">{{
                t('car-show-edit')
            }}</Button>
        </template>
        <!-- Why a control is not available is written where a phone can read it (a tooltip is not). -->
        <p v-if="update_check.refusal !== null" class="text-sm text-muted-foreground">
            {{ update_check.refusal.message }}
        </p>
        <DetailPanel :rows="facts" />
    </IndexFrame>
</template>
