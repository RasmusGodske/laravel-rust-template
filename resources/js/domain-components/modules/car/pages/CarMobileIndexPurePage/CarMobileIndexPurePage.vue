<script setup lang="ts">
import { Inbox } from 'lucide-vue-next';
import { EmptyState } from '@/stock-components/patterns/EmptyState';
import type { ComponentEnvironment } from '@/stock-components/lib/componentEnvironment';
import type { CarMobileIndex } from '../../generated/pages';

defineProps<CarMobileIndex & { componentEnvironment: ComponentEnvironment }>();
</script>

<template>
    <section class="flex flex-col gap-4">
        <EmptyState v-if="cars.length === 0" :icon="Inbox" title="No cars yet" description="Cars show up here." />
        <ul v-else class="divide-y divide-border rounded-lg border border-border bg-card">
            <li v-for="car in cars" :key="car.id" class="px-4 py-3">
                <p class="truncate font-medium text-foreground">{{ car.name }}</p>
                <p class="truncate text-sm text-muted-foreground">{{ car.make }}, {{ car.model_year }}</p>
            </li>
        </ul>
    </section>
</template>
