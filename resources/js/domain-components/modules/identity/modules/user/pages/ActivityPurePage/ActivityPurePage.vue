<script setup lang="ts">
import { EmptyState } from '@/stock-components/patterns/EmptyState';
import { PageHeader } from '@/stock-components/patterns/PageHeader';
import { History } from 'lucide-vue-next';
import type { ComponentEnvironment } from '@/stock-components/lib/componentEnvironment';
import type { IdentityUserActivity } from '@/domain-components/modules/identity/modules/user/generated/pages';

import { useTranslate } from '@/domain-components/modules/identity/modules/user/generated/translations';

const props = defineProps<IdentityUserActivity & { componentEnvironment: ComponentEnvironment }>();
const t = useTranslate(() => props.componentEnvironment);
</script>

<template>
    <section class="flex flex-col gap-6">
        <PageHeader
            :title="t('identity-user-activity-activity')"
            :description="t('identity-user-activity-everything-this-actor-did-as')"
        />
        <EmptyState
            v-if="rows.length === 0"
            :icon="History"
            :title="t('identity-user-activity-nothing-yet')"
            :description="t('identity-user-activity-this-actor-has-not-changed')"
        />
        <ul v-else class="divide-y divide-border rounded-lg border border-border bg-card">
            <li v-for="row in rows" :key="row.id" class="flex flex-col gap-1 px-4 py-3">
                <span class="font-medium text-foreground">{{ row.description }}</span>
                <span class="text-sm text-muted-foreground">
                    {{
                        t('identity-user-activity-detail', {
                            event: row.event_key,
                            subjectType: row.subject_type,
                            subjectId: row.subject_id,
                            performer: row.performer_kind,
                            principal: row.principal_kind,
                            at: row.at,
                        })
                    }}
                </span>
            </li>
        </ul>
    </section>
</template>
