<script setup lang="ts">
import { EmptyState } from '@/stock-components/patterns/EmptyState';
import { PageHeader } from '@/stock-components/patterns/PageHeader';
import { History } from 'lucide-vue-next';
import type { ComponentEnvironment } from '@/stock-components/lib/componentEnvironment';
import type { IdentityUserActivity } from '@/domain-components/modules/identity/modules/user/generated/pages';

defineProps<IdentityUserActivity & { componentEnvironment: ComponentEnvironment }>();
</script>

<template>
    <section class="flex flex-col gap-6">
        <PageHeader title="Activity" description="Everything this actor did, as principal or performer. Ids only." />
        <EmptyState
            v-if="rows.length === 0"
            :icon="History"
            title="Nothing yet"
            description="This actor has not changed anything."
        />
        <ul v-else class="divide-y divide-border rounded-lg border border-border bg-card">
            <li v-for="row in rows" :key="row.id" class="flex flex-col gap-1 px-4 py-3">
                <span class="font-medium text-foreground">{{ row.description }}</span>
                <span class="text-sm text-muted-foreground">
                    {{ row.event_key }} on {{ row.subject_type }} {{ row.subject_id }}, by {{ row.performer_kind }} for
                    {{ row.principal_kind }}, {{ row.at }}
                </span>
            </li>
        </ul>
    </section>
</template>
