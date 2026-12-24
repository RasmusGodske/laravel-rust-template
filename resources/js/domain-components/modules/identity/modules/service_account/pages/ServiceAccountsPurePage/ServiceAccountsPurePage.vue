<!--
Purpose: Service accounts
Who: an admin of this service, looking after the machines that act on its behalf.
Job: find a service account and open what can be done to it.
Reasons, in order:
  1. Find a service account and see whether it works (search).
  2. Make a new one.
  3. Open what can be done to one: tokens, disable.
Not here: what a machine did (its activity page).
-->
<script setup lang="ts">
import { Bot, Inbox, KeyRound, Plus, SearchX, ToggleLeft, ToggleRight } from 'lucide-vue-next';
import { computed, ref } from 'vue';
import { Badge } from '@/stock-components/primitives/Badge';
import { Banner } from '@/stock-components/primitives/Banner';
import { Button } from '@/stock-components/primitives/Button';
import { ActionMenu } from '@/stock-components/primitives/DropdownMenu';
import { DataTable, type DataTableColumn } from '@/stock-components/patterns/DataTable';
import { EmptyState } from '@/stock-components/patterns/EmptyState';
import { FilterBar } from '@/stock-components/patterns/FilterBar';
import { IndexFrame } from '@/stock-components/patterns/IndexFrame';
import { TablePanel, TablePanelFooter } from '@/stock-components/patterns/TablePanel';
import type { ComponentEnvironment } from '@/stock-components/lib/componentEnvironment';
import type { IdentityServiceAccountServiceAccounts } from '@/domain-components/modules/identity/modules/service_account/generated/pages';

import { useTranslate } from '@/domain-components/modules/identity/modules/service_account/generated/translations';

type ServiceAccountListRow = IdentityServiceAccountServiceAccounts['accounts'][number];

const props = defineProps<IdentityServiceAccountServiceAccounts & { componentEnvironment: ComponentEnvironment }>();
const t = useTranslate(() => props.componentEnvironment);

const emit = defineEmits<{
    create: [];
    disable: [id: string];
    enable: [id: string];
    createToken: [id: string, name: string, expiresInDays: number];
}>();

/** The token a menu entry makes: named for what it is for and lasting three months, as the page always made it. */
const TOKEN = { name: 'deploy', days: 90 } as const;

const search = ref('');
const sort = ref<{ key: string; dir: 'asc' | 'desc' }>({ key: 'name', dir: 'asc' });

const columns = computed<DataTableColumn<ServiceAccountListRow>[]>(() => [
    { key: 'name', label: t('identity-service-account-service-accounts-name'), sortable: true },
    { key: 'disabled', label: t('identity-service-account-service-accounts-status') },
    { key: 'actions', label: '', width: '56px' },
]);

const hasNoAccounts = computed(() => props.accounts.length === 0);

const visibleAccounts = computed(() => {
    const needle = search.value.trim().toLowerCase();
    const matching = props.accounts.filter((account) => needle === '' || account.name.toLowerCase().includes(needle));
    const direction = sort.value.dir === 'asc' ? 1 : -1;

    return [...matching].sort((a, b) => {
        const [x, y] = [a.name.toLowerCase(), b.name.toLowerCase()];
        return x < y ? -direction : x > y ? direction : 0;
    });
});

const actionsOf = (account: ServiceAccountListRow) => [
    {
        label: t('identity-service-account-service-accounts-make-a-token'),
        icon: KeyRound,
        onSelect: () => emit('createToken', account.id, TOKEN.name, TOKEN.days),
    },
    account.disabled
        ? {
              label: t('identity-service-account-service-accounts-enable'),
              icon: ToggleRight,
              onSelect: () => emit('enable', account.id),
          }
        : {
              label: t('identity-service-account-service-accounts-disable'),
              icon: ToggleLeft,
              onSelect: () => emit('disable', account.id),
          },
];
</script>

<template>
    <IndexFrame
        :title="t('identity-service-account-service-accounts-service-accounts')"
        :description="t('identity-service-account-service-accounts-machines-that-act-on-their')"
    >
        <template #icon><Bot class="size-5" /></template>
        <template v-if="create_check.refusal === null" #actions>
            <Button @click="emit('create')"
                ><Plus class="size-4" />{{ t('identity-service-account-service-accounts-new-service-account') }}</Button
            >
        </template>

        <Banner v-if="new_secret" intent="success"
            >{{ t('identity-service-account-service-accounts-copy-this-token-now-it') }}
            <code>{{ new_secret }}</code></Banner
        >

        <TablePanel v-if="hasNoAccounts">
            <EmptyState
                :icon="Inbox"
                :title="t('identity-service-account-service-accounts-none-title')"
                :description="t('identity-service-account-service-accounts-none-description')"
            >
                <Button v-if="create_check.refusal === null" @click="emit('create')"
                    ><Plus class="size-4" />{{
                        t('identity-service-account-service-accounts-new-service-account')
                    }}</Button
                >
            </EmptyState>
        </TablePanel>

        <TablePanel v-else>
            <template #toolbar>
                <FilterBar
                    v-model:search="search"
                    searchable
                    :search-placeholder="t('identity-service-account-service-accounts-search')"
                    :search-aria-label="t('identity-service-account-service-accounts-search')"
                    :active-count="search.trim() ? 1 : 0"
                    @clear-all="search = ''"
                />
            </template>

            <EmptyState
                v-if="visibleAccounts.length === 0"
                :icon="SearchX"
                :title="t('identity-service-account-service-accounts-no-match-title')"
                :description="t('identity-service-account-service-accounts-no-match-description')"
            >
                <Button variant="outline" @click="search = ''">{{
                    t('identity-service-account-service-accounts-clear-all')
                }}</Button>
            </EmptyState>
            <DataTable
                v-else
                :rows="visibleAccounts"
                :columns="columns"
                row-key="id"
                :sort="sort"
                @sort="(key, dir) => (sort = { key, dir })"
            >
                <template #cell-name="{ row }"
                    ><span class="font-medium text-foreground">{{ row.name }}</span></template
                >
                <template #cell-disabled="{ row }">
                    <Badge dot :intent="row.disabled ? 'warning' : 'success'">{{
                        row.disabled
                            ? t('identity-service-account-service-accounts-status-disabled')
                            : t('identity-service-account-service-accounts-status-active')
                    }}</Badge>
                </template>
                <template #cell-actions="{ row }">
                    <div class="flex justify-end">
                        <ActionMenu
                            :component-environment="componentEnvironment"
                            :label="t('identity-service-account-service-accounts-actions')"
                            :items="actionsOf(row)"
                        />
                    </div>
                </template>
            </DataTable>

            <template #footer>
                <TablePanelFooter
                    :count="visibleAccounts.length"
                    :count-label="
                        t('identity-service-account-service-accounts-count-label', { count: visibleAccounts.length })
                    "
                />
            </template>
        </TablePanel>
    </IndexFrame>
</template>
