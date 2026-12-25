<!--
Purpose: Service accounts
Who: an admin of this service, looking after the machines that act on its behalf.
Job: find a service account and open what can be done to it.
Reasons, in order:
  1. Find a service account and see whether it works (search).
  2. Create one (a dialog opened by the action at the top right, or in the empty state).
  3. Open what can be done to one: tokens, disable.
Not here: what a machine did (its activity page).
UX decisions: collection-display.can-grow, row-actions-display.several, empty-display.nothing-yet, empty-display.nothing-matches, page-actions-placement.main, form-placement.small, new-thing-wording.made-now, action-feedback.worked, action-feedback.failed, action-confirmation.can-be-undone, unavailable-display.never-allowed, column-sorting.quick-and-useful, column-sorting.slow-or-unused
-->
<script setup lang="ts">
import { serviceAccountRowActions } from './serviceAccountRowActions';
import { Bot, Inbox, KeyRound, Plus, SearchX, ToggleLeft, ToggleRight } from 'lucide-vue-next';
import { computed, ref } from 'vue';
import { Badge } from '@/stock-components/primitives/Badge';
import { Banner } from '@/stock-components/primitives/Banner';
import { Button } from '@/stock-components/primitives/Button';
import { ActionMenu } from '@/stock-components/primitives/DropdownMenu';
import { ListRow } from '@/stock-components/primitives/ListRow';
import { ServiceAccountCreateDialog } from '../../components/ServiceAccountCreateDialog';
import { DataTable, type DataTableColumn } from '@/stock-components/patterns/DataTable';
import { EmptyState } from '@/stock-components/patterns/EmptyState';
import { FilterBar } from '@/stock-components/patterns/FilterBar';
import { IndexFrame } from '@/stock-components/patterns/IndexFrame';
import { TablePanel, TablePanelFooter } from '@/stock-components/patterns/TablePanel';
import type { ComponentEnvironment } from '@/stock-components/lib/componentEnvironment';
import type { IdentityServiceAccountServiceAccounts } from '@/domain-components/modules/identity/modules/service_account/generated/pages';

import { useTranslate } from '@/domain-components/modules/identity/modules/service_account/generated/translations';

type ServiceAccountListRow = IdentityServiceAccountServiceAccounts['accounts'][number];

const props = withDefaults(
    defineProps<
        IdentityServiceAccountServiceAccounts & {
            /** What the server refused when an account was made, by field. */
            errors?: Partial<Record<'name', string>>;
            processing?: boolean;
            componentEnvironment: ComponentEnvironment;
        }
    >(),
    { errors: () => ({}), processing: false },
);
const t = useTranslate(() => props.componentEnvironment);

const emit = defineEmits<{
    create: [name: string];
    disable: [id: string];
    enable: [id: string];
    createToken: [id: string, name: string, expiresInDays: number];
}>();

/** The token a menu entry makes: named for what it is for and lasting three months, as the page always made it. */
const TOKEN = { name: 'deploy', days: 90 } as const;

/** The dialog that makes a service account is open (the connected page closes it when the account is saved). */
const creating = defineModel<boolean>('creating', { default: false });

/** A narrow screen (a phone) gets rows, not a table (`collection-display.can-grow@phone`). */
const onPhone = computed(() => props.componentEnvironment.width < 640);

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

const actionsOf = (account: ServiceAccountListRow) =>
    serviceAccountRowActions(account, t, {
        createToken: (id) => emit('createToken', id, TOKEN.name, TOKEN.days),
        enable: (id) => emit('enable', id),
        disable: (id) => emit('disable', id),
    });
</script>

<template>
    <IndexFrame
        :title="t('identity-service-account-service-accounts-service-accounts')"
        :description="t('identity-service-account-service-accounts-machines-that-act-on-their')"
    >
        <template #icon><Bot class="size-5" /></template>
        <template v-if="create_check.refusal === null" #actions>
            <Button @click="creating = true"
                ><Plus class="size-4" />{{ t('identity-service-account-service-accounts-new-service-account') }}</Button
            >
        </template>

        <Banner v-if="new_secret" intent="success"
            >{{ t('identity-service-account-service-accounts-copy-this-token-now-it') }}
            <code>{{ new_secret }}</code></Banner
        >

        <TablePanel v-if="hasNoAccounts" ux-decision="collection-display.can-grow">
            <EmptyState
                ux-decision="empty-display.nothing-yet"
                :icon="Inbox"
                :title="t('identity-service-account-service-accounts-none-title')"
                :description="t('identity-service-account-service-accounts-none-description')"
            >
                <Button v-if="create_check.refusal === null" @click="creating = true"
                    ><Plus class="size-4" />{{
                        t('identity-service-account-service-accounts-new-service-account')
                    }}</Button
                >
            </EmptyState>
        </TablePanel>

        <TablePanel v-else ux-decision="collection-display.can-grow">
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
                ux-decision="empty-display.nothing-matches"
                :icon="SearchX"
                :title="t('identity-service-account-service-accounts-no-match-title')"
                :description="t('identity-service-account-service-accounts-no-match-description')"
            >
                <Button variant="outline" @click="search = ''">{{
                    t('identity-service-account-service-accounts-clear-all')
                }}</Button>
            </EmptyState>
            <ul v-else-if="onPhone" class="divide-y divide-border" data-testid="service-account-rows">
                <ListRow v-for="account in visibleAccounts" :key="account.id" :title="account.name">
                    <template #trailing>
                        <Badge dot :intent="account.disabled ? 'warning' : 'success'">{{
                            account.disabled
                                ? t('identity-service-account-service-accounts-status-disabled')
                                : t('identity-service-account-service-accounts-status-active')
                        }}</Badge>
                    </template>
                    <template #actions>
                        <ActionMenu
                            ux-decision="row-actions-display.several"
                            :component-environment="componentEnvironment"
                            :label="t('identity-service-account-service-accounts-actions')"
                            :items="actionsOf(account)"
                        />
                    </template>
                </ListRow>
            </ul>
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
                            ux-decision="row-actions-display.several"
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

        <ServiceAccountCreateDialog
            v-model="creating"
            :errors="errors"
            :processing="processing"
            :component-environment="componentEnvironment"
            @submit="(name) => emit('create', name)"
        />
    </IndexFrame>
</template>
