<!--
Purpose: Users
Who: an admin of this service, looking after who may use it.
Job: find a person and change what they may do.
Reasons, in order:
  1. Find a person (search, role and status) and see their role and whether they are active.
  2. Invite a person.
  3. Open what can be done to one person (admin, disable, activity, factors): the row menu.
Not here: a person's own profile and security (their own pages).
-->
<script setup lang="ts">
import {
    Activity,
    Inbox,
    Plus,
    SearchX,
    ShieldCheck,
    ShieldOff,
    ShieldPlus,
    ToggleLeft,
    ToggleRight,
    Trash2,
    Users,
} from 'lucide-vue-next';
import { computed, ref } from 'vue';
import { Badge, type BadgeIntent } from '@/stock-components/primitives/Badge';
import { Button } from '@/stock-components/primitives/Button';
import { ActionMenu } from '@/stock-components/primitives/DropdownMenu';
import { DataTable, type DataTableColumn } from '@/stock-components/patterns/DataTable';
import { EmptyState } from '@/stock-components/patterns/EmptyState';
import { FilterBar } from '@/stock-components/patterns/FilterBar';
import { IndexFrame } from '@/stock-components/patterns/IndexFrame';
import { SelectFilter } from '@/stock-components/patterns/SelectFilter';
import { TablePanel, TablePanelFooter } from '@/stock-components/patterns/TablePanel';
import type { ComponentEnvironment } from '@/stock-components/lib/componentEnvironment';
import type { IdentityUserUsers } from '@/domain-components/modules/identity/modules/user/generated/pages';

import { useTranslate } from '@/domain-components/modules/identity/modules/user/generated/translations';

type UserListRow = IdentityUserUsers['users'][number];
type UserStatus = 'active' | 'disabled' | 'erased';

const props = defineProps<IdentityUserUsers & { componentEnvironment: ComponentEnvironment }>();
const t = useTranslate(() => props.componentEnvironment);

const emit = defineEmits<{
    invite: [];
    setAdmin: [id: string, makeAdmin: boolean];
    disable: [id: string];
    enable: [id: string];
    erase: [id: string];
    twoFactor: [id: string];
    activity: [id: string];
}>();

const search = ref('');
const roleFilter = ref<string | null>(null);
const statusFilter = ref<string | null>(null);
const sort = ref<{ key: string; dir: 'asc' | 'desc' }>({ key: 'name', dir: 'asc' });

const statusOf = (user: UserListRow): UserStatus => (user.erased ? 'erased' : user.disabled ? 'disabled' : 'active');
const statuses: { value: UserStatus; intent: BadgeIntent; label: () => string }[] = [
    { value: 'active', intent: 'success', label: () => t('identity-user-users-status-active') },
    { value: 'disabled', intent: 'warning', label: () => t('identity-user-users-status-disabled') },
    { value: 'erased', intent: 'neutral', label: () => t('identity-user-users-status-erased') },
];
const statusEntry = (user: UserListRow) => statuses.find((entry) => entry.value === statusOf(user)) ?? statuses[0]!;

const columns = computed<DataTableColumn<UserListRow>[]>(() => [
    { key: 'name', label: t('identity-user-users-name'), sortable: true },
    { key: 'email', label: t('identity-user-users-email'), sortable: true },
    { key: 'is_admin', label: t('identity-user-users-role') },
    { key: 'status', label: t('identity-user-users-status') },
    { key: 'actions', label: '', width: '56px' },
]);
const roleOptions = computed(() => [
    { value: 'admin', label: t('identity-user-users-admin') },
    { value: 'member', label: t('identity-user-users-member') },
]);
const statusOptions = computed(() => statuses.map((entry) => ({ value: entry.value, label: entry.label() })));

const hasNoUsers = computed(() => props.users.length === 0);
const activeCount = computed(
    () => (search.value.trim() ? 1 : 0) + (roleFilter.value ? 1 : 0) + (statusFilter.value ? 1 : 0),
);

const visibleUsers = computed(() => {
    const needle = search.value.trim().toLowerCase();
    const matching = props.users.filter(
        (user) =>
            (needle === '' || `${user.name} ${user.email}`.toLowerCase().includes(needle)) &&
            (roleFilter.value === null || (user.is_admin ? 'admin' : 'member') === roleFilter.value) &&
            (statusFilter.value === null || statusOf(user) === statusFilter.value),
    );
    const direction = sort.value.dir === 'asc' ? 1 : -1;
    const key = (user: UserListRow) => (sort.value.key === 'email' ? user.email : user.name).toLowerCase();

    return [...matching].sort((a, b) => (key(a) < key(b) ? -direction : key(a) > key(b) ? direction : 0));
});

function clearAll() {
    search.value = '';
    roleFilter.value = null;
    statusFilter.value = null;
}

/** What a row's menu offers: what the buttons on a row did before, nothing new. An erased user has no person left to act on. */
const actionsOf = (user: UserListRow) => [
    { label: t('identity-user-users-activity'), icon: Activity, onSelect: () => emit('activity', user.id) },
    { label: t('identity-user-users-two-factor'), icon: ShieldCheck, onSelect: () => emit('twoFactor', user.id) },
    ...(user.erased
        ? []
        : [
              {
                  label: user.is_admin ? t('identity-user-users-remove-admin') : t('identity-user-users-make-admin'),
                  icon: user.is_admin ? ShieldOff : ShieldPlus,
                  onSelect: () => emit('setAdmin', user.id, !user.is_admin),
              },
              user.disabled
                  ? {
                        label: t('identity-user-users-enable'),
                        icon: ToggleRight,
                        onSelect: () => emit('enable', user.id),
                    }
                  : {
                        label: t('identity-user-users-disable'),
                        icon: ToggleLeft,
                        onSelect: () => emit('disable', user.id),
                    },
              {
                  label: t('identity-user-users-erase'),
                  icon: Trash2,
                  intent: 'destructive' as const,
                  onSelect: () => emit('erase', user.id),
              },
          ]),
];
</script>

<template>
    <IndexFrame :title="t('identity-user-users-users')" :description="t('identity-user-users-disable-a-user-to-stop')">
        <template #icon><Users class="size-5" /></template>
        <template v-if="invite_check.refusal === null" #actions>
            <Button @click="emit('invite')"><Plus class="size-4" />{{ t('identity-user-users-invite-a-user') }}</Button>
        </template>

        <TablePanel v-if="hasNoUsers">
            <EmptyState
                :icon="Inbox"
                :title="t('identity-user-users-no-users-title')"
                :description="t('identity-user-users-no-users-description')"
            >
                <Button v-if="invite_check.refusal === null" @click="emit('invite')"
                    ><Plus class="size-4" />{{ t('identity-user-users-invite-a-user') }}</Button
                >
            </EmptyState>
        </TablePanel>

        <TablePanel v-else>
            <template #toolbar>
                <FilterBar
                    v-model:search="search"
                    searchable
                    :search-placeholder="t('identity-user-users-search')"
                    :search-aria-label="t('identity-user-users-search')"
                    :active-count="activeCount"
                    @clear-all="clearAll"
                >
                    <SelectFilter
                        v-model="roleFilter"
                        :component-environment="componentEnvironment"
                        :label="t('identity-user-users-role')"
                        testid="user-role-filter"
                        :placeholder="t('identity-user-users-any')"
                        :options="roleOptions"
                    />
                    <SelectFilter
                        v-model="statusFilter"
                        :component-environment="componentEnvironment"
                        :label="t('identity-user-users-status')"
                        testid="user-status-filter"
                        :placeholder="t('identity-user-users-any')"
                        :options="statusOptions"
                    />
                </FilterBar>
            </template>

            <EmptyState
                v-if="visibleUsers.length === 0"
                :icon="SearchX"
                :title="t('identity-user-users-no-match-title')"
                :description="t('identity-user-users-no-match-description')"
            >
                <Button variant="outline" @click="clearAll">{{ t('identity-user-users-clear-all') }}</Button>
            </EmptyState>
            <DataTable
                v-else
                :rows="visibleUsers"
                :columns="columns"
                row-key="id"
                :sort="sort"
                @sort="(key, dir) => (sort = { key, dir })"
            >
                <template #cell-name="{ row }"
                    ><span class="font-medium text-foreground">{{ row.name }}</span></template
                >
                <template #cell-is_admin="{ row }">{{
                    row.is_admin ? t('identity-user-users-admin') : t('identity-user-users-member')
                }}</template>
                <template #cell-status="{ row }">
                    <Badge dot :intent="statusEntry(row).intent">{{ statusEntry(row).label() }}</Badge>
                </template>
                <template #cell-actions="{ row }">
                    <div class="flex justify-end">
                        <ActionMenu
                            :component-environment="componentEnvironment"
                            :label="t('identity-user-users-actions')"
                            :items="actionsOf(row)"
                        />
                    </div>
                </template>
            </DataTable>

            <template #footer>
                <TablePanelFooter
                    :count="visibleUsers.length"
                    :count-label="t('identity-user-users-count-label', { count: visibleUsers.length })"
                />
            </template>
        </TablePanel>
    </IndexFrame>
</template>
