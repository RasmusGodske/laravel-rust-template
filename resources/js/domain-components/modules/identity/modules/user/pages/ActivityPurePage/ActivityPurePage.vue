<!--
Purpose: Activity
Who: an admin of this service, asking what a person did.
Job: read what one person or machine did, and when.
Reasons, in order:
  1. Find an entry by what happened, to what and when (search, newest first).
  2. See whether it was done by the person or for them.
Not here: changing anything (this is only a record).
-->
<script setup lang="ts">
import { History, SearchX } from 'lucide-vue-next';
import { computed, ref } from 'vue';
import { Button } from '@/stock-components/primitives/Button';
import { DataTable, type DataTableColumn } from '@/stock-components/patterns/DataTable';
import { EmptyState } from '@/stock-components/patterns/EmptyState';
import { FilterBar } from '@/stock-components/patterns/FilterBar';
import { IndexFrame } from '@/stock-components/patterns/IndexFrame';
import { TablePanel, TablePanelFooter } from '@/stock-components/patterns/TablePanel';
import { formatWhen, parseServerTime } from '@/stock-components/lib/formatWhen';
import type { ComponentEnvironment } from '@/stock-components/lib/componentEnvironment';
import type { IdentityUserActivity } from '@/domain-components/modules/identity/modules/user/generated/pages';

import { useTranslate } from '@/domain-components/modules/identity/modules/user/generated/translations';

type ActivityListRow = IdentityUserActivity['rows'][number];

const props = defineProps<IdentityUserActivity & { componentEnvironment: ComponentEnvironment }>();
const t = useTranslate(() => props.componentEnvironment);

const search = ref('');
const sort = ref<{ key: string; dir: 'asc' | 'desc' }>({ key: 'at', dir: 'desc' });

const columns = computed<DataTableColumn<ActivityListRow>[]>(() => [
    { key: 'description', label: t('identity-user-activity-what') },
    { key: 'event_key', label: t('identity-user-activity-event') },
    { key: 'subject_type', label: t('identity-user-activity-about') },
    { key: 'performer_kind', label: t('identity-user-activity-done-by') },
    { key: 'at', label: t('identity-user-activity-when'), sortable: true },
]);

const hasNoEvents = computed(() => props.rows.length === 0);

const visibleEvents = computed(() => {
    const needle = search.value.trim().toLowerCase();
    const matching = props.rows.filter(
        (row) =>
            needle === '' ||
            `${row.description} ${row.event_key} ${row.subject_type} ${row.subject_id}`.toLowerCase().includes(needle),
    );
    const direction = sort.value.dir === 'asc' ? 1 : -1;
    const time = (row: ActivityListRow) => parseServerTime(row.at)?.getTime() ?? 0;

    return [...matching].sort((a, b) => (time(a) - time(b)) * direction);
});
</script>

<template>
    <IndexFrame
        :title="t('identity-user-activity-activity')"
        :description="t('identity-user-activity-everything-this-actor-did-as')"
    >
        <template #icon><History class="size-5" /></template>

        <TablePanel v-if="hasNoEvents" ux-decision="collection-display.can-grow">
            <EmptyState
                ux-decision="empty-display.nothing-to-make"
                :icon="History"
                :title="t('identity-user-activity-nothing-yet')"
                :description="t('identity-user-activity-this-actor-has-not-changed')"
            />
        </TablePanel>

        <TablePanel v-else ux-decision="collection-display.can-grow">
            <template #toolbar>
                <FilterBar
                    v-model:search="search"
                    searchable
                    :search-placeholder="t('identity-user-activity-search')"
                    :search-aria-label="t('identity-user-activity-search')"
                    :active-count="search.trim() ? 1 : 0"
                    @clear-all="search = ''"
                />
            </template>

            <EmptyState
                v-if="visibleEvents.length === 0"
                ux-decision="empty-display.nothing-matches"
                :icon="SearchX"
                :title="t('identity-user-activity-no-match-title')"
                :description="t('identity-user-activity-no-match-description')"
            >
                <Button variant="outline" @click="search = ''">{{ t('identity-user-activity-clear-all') }}</Button>
            </EmptyState>
            <DataTable
                v-else
                :rows="visibleEvents"
                :columns="columns"
                row-key="id"
                :sort="sort"
                @sort="(key, dir) => (sort = { key, dir })"
            >
                <template #cell-description="{ row }"
                    ><span class="font-medium text-foreground">{{ row.description }}</span></template
                >
                <template #cell-event_key="{ row }"
                    ><span class="font-mono text-xs text-foreground">{{ row.event_key }}</span></template
                >
                <template #cell-subject_type="{ row }">
                    <div class="flex flex-col">
                        <span class="text-foreground">{{ row.subject_type }}</span>
                        <span class="font-mono text-xs text-muted-foreground">{{ row.subject_id }}</span>
                    </div>
                </template>
                <template #cell-performer_kind="{ row }">{{
                    t('identity-user-activity-by-for', { performer: row.performer_kind, principal: row.principal_kind })
                }}</template>
                <template #cell-at="{ row }">{{ formatWhen(row.at, componentEnvironment) }}</template>
            </DataTable>

            <template #footer>
                <TablePanelFooter
                    :count="visibleEvents.length"
                    :count-label="t('identity-user-activity-count-label', { count: visibleEvents.length })"
                />
            </template>
        </TablePanel>
    </IndexFrame>
</template>
