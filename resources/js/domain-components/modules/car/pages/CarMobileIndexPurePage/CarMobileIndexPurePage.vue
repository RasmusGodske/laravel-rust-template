<!--
Purpose: Cars, on a phone
Who: a person with the phone app open, wanting the cars at a glance.
Job: see which cars there are.
Reasons, in order:
  1. See the cars, one under the other.
Not here: searching, sorting or changing a car (the full list and its pages are on the web).
UX decisions: collection-display.can-grow, empty-display.nothing-to-make
-->
<script setup lang="ts">
import { Inbox } from 'lucide-vue-next';
import { EmptyState } from '@/stock-components/patterns/EmptyState';
import type { ComponentEnvironment } from '@/stock-components/lib/componentEnvironment';
import type { CarMobileIndex } from '../../generated/pages';

import { useTranslate } from '@/domain-components/modules/car/generated/translations';

const props = defineProps<CarMobileIndex & { componentEnvironment: ComponentEnvironment }>();
const t = useTranslate(() => props.componentEnvironment);
</script>

<template>
    <section class="flex flex-col gap-4">
        <EmptyState
            v-if="cars.length === 0"
            ux-decision="empty-display.nothing-to-make"
            :icon="Inbox"
            :title="t('car-mobile-index-no-cars-yet')"
            :description="t('car-mobile-index-cars-show-up-here')"
        />
        <ul v-else class="divide-y divide-border rounded-lg border border-border bg-card">
            <li v-for="car in cars" :key="car.id" class="px-4 py-3">
                <p class="truncate font-medium text-foreground">{{ car.name }}</p>
                <p class="truncate text-sm text-muted-foreground">{{ car.make }}, {{ car.model_year }}</p>
            </li>
        </ul>
    </section>
</template>
