<script setup lang="ts">
import { Inbox } from 'lucide-vue-next';
import { Button } from '@/stock-components/primitives/Button';
import { EmptyState } from '@/stock-components/patterns/EmptyState';
import { PageHeader } from '@/stock-components/patterns/PageHeader';
import type { ComponentEnvironment } from '@/stock-components/lib/componentEnvironment';
import type { CarIndex } from '../../generated/pages';

defineProps<CarIndex & { componentEnvironment: ComponentEnvironment }>();

const emit = defineEmits<{
    create: [];
    open: [id: string];
}>();
</script>

<template>
    <section class="flex flex-col gap-6">
        <PageHeader title="Cars" description="Every car in the fleet.">
            <template v-if="create_check.refusal === null" #actions>
                <Button @click="emit('create')">New car</Button>
            </template>
        </PageHeader>
        <EmptyState v-if="cars.length === 0" :icon="Inbox" title="No cars yet" description="Create the first one." />
        <ul v-else class="divide-y divide-border rounded-lg border border-border bg-card">
            <li v-for="car in cars" :key="car.id" class="flex items-center justify-between gap-4 px-4 py-3">
                <div class="min-w-0">
                    <p class="truncate font-medium text-foreground">{{ car.name }}</p>
                    <p class="truncate text-sm text-muted-foreground">{{ car.make }}, {{ car.model_year }}</p>
                </div>
                <Button variant="outline" size="sm" @click="emit('open', car.id)">Open</Button>
            </li>
        </ul>
    </section>
</template>
