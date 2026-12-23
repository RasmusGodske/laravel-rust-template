<script setup lang="ts">
import { useComponentEnvironment } from '@/stock-components/lib/componentEnvironment';
import { useForm } from '@inertiajs/vue3';
import AdminLayout from '@/connected-components/modules/web_shell/modules/admin/components/AdminLayout.vue';
import { UserInvitePurePage } from '@/domain-components/modules/identity/modules/user/pages/UserInvitePurePage';
import { invite } from '@/domain-components/modules/identity/modules/user/generated/actions/handlers/web';
import type { IdentityUserUserInvite } from '@/domain-components/modules/identity/modules/user/generated/pages';

const environment = useComponentEnvironment();
const props = defineProps<IdentityUserUserInvite>();
const form = useForm({ name: '', email: '', make_admin: false });
// The trail above the page (Users / Invite a user) is the way back; the page's own header says its name.
defineOptions({
    layout: (props: IdentityUserUserInvite) => [
        AdminLayout,
        { title: props.breadcrumbs.at(-1)?.label ?? '', breadcrumbs: props.breadcrumbs, titleInBar: false },
    ],
});

function send(values: { name: string; email: string; make_admin: boolean }) {
    form.name = values.name;
    form.email = values.email;
    form.make_admin = values.make_admin;
    form.post(invite().url);
}
</script>

<template>
    <UserInvitePurePage
        v-bind="props"
        :errors="form.errors"
        :processing="form.processing"
        :component-environment="environment"
        @invite="send"
    />
</template>
