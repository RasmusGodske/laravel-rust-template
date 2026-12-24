<script setup lang="ts">
import { Inbox } from 'lucide-vue-next';
import { EmptyState } from '@/stock-components/patterns/EmptyState';
import type { ComponentEnvironment } from '@/stock-components/lib/componentEnvironment';
import type { CarMobileIndex } from '../../generated/pages';

import { useTranslate } from '@/domain-components/modules/car/generated/translations';

const props = defineProps<CarMobileIndex & { componentEnvironment: ComponentEnvironment }>();
const t = useTranslate(() => props.componentEnvironment);
</script>

<!--
UX decisions: collection-display.can-grow, empty-display.nothing-to-make
-->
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
