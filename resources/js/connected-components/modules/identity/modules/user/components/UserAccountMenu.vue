<script setup lang="ts">
// The signed-in person's account at the foot of a sidebar, connected: a choice takes the person to the page it names. In the strip of icons it is the avatar alone.
import { router } from '@inertiajs/vue3';
import { useComponentEnvironment } from '@/stock-components/lib/componentEnvironment';
import { useShellSidebar } from '@/stock-components/shells/AppShell';
import { profile } from '@/domain-components/modules/identity/modules/user/generated/actions/handlers/web';
import {
    security,
    signOut,
} from '@/domain-components/modules/identity/modules/authentication/generated/actions/handlers/web';
import type { AccountMenuEntry } from '@/stock-components/patterns/AccountMenu';
import {
    UserAccountMenu,
    type UserAccountChoice,
} from '@/domain-components/modules/identity/modules/user/components/UserAccountMenu';

const props = withDefaults(
    defineProps<{
        person: { name: string; email: string };
        /** Entries of the area's own, in the first group of the menu (the administration area's way back to the app). */
        extraEntries?: AccountMenuEntry[];
    }>(),
    { extraEntries: () => [] },
);
const environment = useComponentEnvironment();
const sidebar = useShellSidebar();

const emit = defineEmits<{ choose: [id: string] }>();
function choose(choice: UserAccountChoice) {
    if (choice === 'profile') router.visit(profile());
    else if (choice === 'security') router.visit(security());
    else if (choice === 'sign-out') router.visit(signOut());
    else emit('choose', choice);
}
</script>

<template>
    <!-- The strip of icons has no room for a second inset: the foot of the sidebar already has its own, and the avatar is centred in what is left. -->
    <div :class="sidebar.open.value ? 'p-2' : ''">
        <UserAccountMenu
            :component-environment="environment"
            :name="person.name"
            :email="person.email"
            :extra-entries="props.extraEntries"
            :collapsed="!sidebar.open.value"
            @choose="choose"
        />
    </div>
</template>
