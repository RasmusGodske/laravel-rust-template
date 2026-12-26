<!--
Purpose: Users
Who: an admin of this service, looking after who may use it.
Job: find a person and change what they may do.
Reasons, in order:
  1. Find a person (search, role and status) and see their role and whether they are active.
  2. Invite a person (a dialog opened by the action at the top right, or in the empty state).
  3. Open what can be done to one person (admin, disable, activity, factors): the row menu.
Not here: a person's own profile and security (their own pages).
Modal: invites one person (name, email, admin or not), and asks once more before a person is erased for good, naming what goes with it.
UX decisions: collection-display.can-grow, row-actions-display.several, empty-display.nothing-yet, empty-display.nothing-matches, page-actions-placement.main, form-placement.small, action-feedback.worked, action-feedback.failed, action-confirmation.can-be-undone, action-confirmation.reaches-further, unavailable-display.never-allowed, column-sorting.quick-and-useful, column-sorting.slow-or-unused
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
import { listedUsers, statusOf } from './listedUsers';
import { userRowActions } from './userRowActions';
import { Badge, type BadgeIntent } from '@/stock-components/primitives/Badge';
import { Button } from '@/stock-components/primitives/Button';
import { ActionMenu } from '@/stock-components/primitives/DropdownMenu';
import { ListRow } from '@/stock-components/primitives/ListRow';
import { ConfirmDialog } from '@/stock-components/patterns/ConfirmDialog';
import { UserInviteDialog } from '../../components/UserInviteDialog';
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

const props = withDefaults(
    defineProps<
        IdentityUserUsers & {
            /** What the server refused when a person was invited, by field. */
            errors?: Partial<Record<'name' | 'email' | 'make_admin', string>>;
            processing?: boolean;
            componentEnvironment: ComponentEnvironment;
        }
    >(),
    { errors: () => ({}), processing: false },
);
const t = useTranslate(() => props.componentEnvironment);

const emit = defineEmits<{
    invite: [values: { name: string; email: string; make_admin: boolean }];
    setAdmin: [id: string, makeAdmin: boolean];
    disable: [id: string];
    enable: [id: string];
    erase: [id: string];
    twoFactor: [id: string];
    activity: [id: string];
}>();

/** The dialog that invites a person is open (the connected page closes it when the invitation is sent). */
const inviting = defineModel<boolean>('inviting', { default: false });

/** A narrow screen (a phone) gets rows, not a table (`collection-display.can-grow@phone`). */
const onPhone = computed(() => props.componentEnvironment.width < 640);

/** The person the admin chose to erase: nothing goes until the question is answered. */
const erasingId = ref<string | null>(null);
const erasing = computed({
    get: () => erasingId.value !== null,
    set: (open: boolean) => {
        if (!open) erasingId.value = null;
    },
});

/** Whom the question names: the confirmation is titled with the person, not with the act. */
const erasingName = computed(() => props.users.find((user) => user.id === erasingId.value)?.name ?? '');

const search = ref('');
const roleFilter = ref<string | null>(null);
const statusFilter = ref<string | null>(null);
const sort = ref<{ key: string; dir: 'asc' | 'desc' }>({ key: 'name', dir: 'asc' });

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

const visibleUsers = computed(() =>
    listedUsers(props.users, {
        search: search.value,
        role: roleFilter.value,
        status: statusFilter.value,
        sort: sort.value,
    }),
);

function clearAll() {
    search.value = '';
    roleFilter.value = null;
    statusFilter.value = null;
}

const actionsOf = (user: UserListRow) =>
    userRowActions(user, t, {
        activity: (id) => emit('activity', id),
        twoFactor: (id) => emit('twoFactor', id),
        setAdmin: (id, makeAdmin) => emit('setAdmin', id, makeAdmin),
        disable: (id) => emit('disable', id),
        enable: (id) => emit('enable', id),
        erase: (id) => (erasingId.value = id),
    });
</script>

<template>
    <IndexFrame :title="t('identity-user-users-users')" :description="t('identity-user-users-disable-a-user-to-stop')">
        <template #icon><Users class="size-5" /></template>
        <template v-if="invite_check.refusal === null" #actions>
            <Button @click="inviting = true"
                ><Plus class="size-4" />{{ t('identity-user-users-invite-a-user') }}</Button
            >
        </template>

        <TablePanel v-if="hasNoUsers" ux-decision="collection-display.can-grow">
            <EmptyState
                ux-decision="empty-display.nothing-yet"
                :icon="Inbox"
                :title="t('identity-user-users-no-users-title')"
                :description="t('identity-user-users-no-users-description')"
            >
                <Button v-if="invite_check.refusal === null" @click="inviting = true"
                    ><Plus class="size-4" />{{ t('identity-user-users-invite-a-user') }}</Button
                >
            </EmptyState>
        </TablePanel>

        <TablePanel v-else ux-decision="collection-display.can-grow">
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
                ux-decision="empty-display.nothing-matches"
                :icon="SearchX"
                :title="t('identity-user-users-no-match-title')"
                :description="t('identity-user-users-no-match-description')"
            >
                <Button variant="outline" @click="clearAll">{{ t('identity-user-users-clear-all') }}</Button>
            </EmptyState>
            <ul v-else-if="onPhone" class="divide-y divide-border" data-testid="user-rows">
                <ListRow v-for="user in visibleUsers" :key="user.id" :title="user.name">
                    <template #subtitle>
                        <span class="block truncate">{{ user.email }}</span>
                        <span class="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
                            <Badge dot :intent="statusEntry(user).intent">{{ statusEntry(user).label() }}</Badge>
                            <span>{{
                                user.is_admin ? t('identity-user-users-admin') : t('identity-user-users-member')
                            }}</span>
                        </span>
                    </template>
                    <template #actions>
                        <ActionMenu
                            ux-decision="row-actions-display.several"
                            :component-environment="componentEnvironment"
                            :label="t('identity-user-users-actions')"
                            :items="actionsOf(user)"
                        />
                    </template>
                </ListRow>
            </ul>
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
                            ux-decision="row-actions-display.several"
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

        <ConfirmDialog
            v-model:open="erasing"
            ux-decision="action-confirmation.reaches-further"
            destructive
            :component-environment="componentEnvironment"
            :title="t('identity-user-users-erase-title', { name: erasingName })"
            :description="t('identity-user-users-erase-consequences')"
            :confirm-label="t('identity-user-users-erase-confirm')"
            :cancel-label="t('identity-user-users-erase-keep')"
            @confirm="() => erasingId !== null && emit('erase', erasingId)"
        />

        <UserInviteDialog
            v-model="inviting"
            :errors="errors"
            :processing="processing"
            :component-environment="componentEnvironment"
            @submit="(values) => emit('invite', values)"
        />
    </IndexFrame>
</template>
