<script setup lang="ts">
// The signed-in person's account at the foot of a sidebar: the stock account menu, handed what a user is and which entries exist (personal settings, security,
// administration for a person who may open it, sign out). It says which one was chosen; the connected twin takes the person there.
import { computed, type PropType } from 'vue';
import { LogOut, Settings, ShieldCheck, UserCog } from 'lucide-vue-next';
import { AccountMenu } from '@/stock-components/patterns/AccountMenu';
import type { AccountMenuEntry, AccountMenuGroup } from '@/stock-components/patterns/AccountMenu';
import type { ComponentEnvironment } from '@/stock-components/lib/componentEnvironment';
import { useTranslate } from '@/domain-components/modules/identity/modules/user/generated/translations';

/** What was chosen: one of the entries of a user, or the id of an entry the area added (`extraEntries`). */
export type UserAccountChoice = 'profile' | 'security' | 'administration' | 'sign-out' | (string & {});

const props = defineProps({
    componentEnvironment: { type: Object as PropType<ComponentEnvironment>, required: true },
    name: { type: String, required: true },
    email: { type: String, required: true },
    /** Whether the person may open the administration area: only then it is an entry. */
    showsAdmin: { type: Boolean, default: false },
    /** The strip of icons: the avatar alone. */
    collapsed: { type: Boolean, default: false },
    /** Entries of the area's own, in the first group of the menu, after the person's own. */
    extraEntries: { type: Array as PropType<AccountMenuEntry[]>, default: () => [] },
});
const emit = defineEmits<{ choose: [choice: UserAccountChoice] }>();
const open = defineModel<boolean | undefined>('open');
const t = useTranslate(() => props.componentEnvironment);

const groups = computed<AccountMenuGroup[]>(() => [
    {
        entries: [
            { id: 'profile', label: t('identity-user-user-account-menu-personal-settings'), icon: Settings },
            { id: 'security', label: t('identity-user-user-account-menu-security'), icon: ShieldCheck },
            ...(props.showsAdmin
                ? [{ id: 'administration', label: t('identity-user-user-account-menu-administration'), icon: UserCog }]
                : []),
            ...props.extraEntries,
        ],
    },
    {
        entries: [
            {
                id: 'sign-out',
                label: t('identity-user-user-account-menu-sign-out'),
                icon: LogOut,
                intent: 'destructive' as const,
            },
        ],
    },
]);
</script>

<template>
    <!-- The strip of icons has no room for a second inset: the foot of the sidebar already has its own, and the avatar is centred in what is left. -->
    <div :class="collapsed ? '' : 'p-2'">
        <AccountMenu
            v-model:open="open"
            :component-environment="componentEnvironment"
            :name="name"
            :detail="email"
            :groups="groups"
            :collapsed="collapsed"
            @select="(id) => emit('choose', id as UserAccountChoice)"
        >
            <template v-if="$slots.extra" #extra><slot name="extra" /></template>
            <template v-if="$slots.footer" #footer><slot name="footer" /></template>
        </AccountMenu>
    </div>
</template>
