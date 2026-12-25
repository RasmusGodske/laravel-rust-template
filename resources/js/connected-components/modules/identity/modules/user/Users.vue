<script setup lang="ts">
import { useComponentEnvironment } from '@/stock-components/lib/componentEnvironment';
import { router, useForm } from '@inertiajs/vue3';
import { ref, watch } from 'vue';
import AppLayout from '@/connected-components/modules/web_shell/modules/app/components/AppLayout.vue';
import { UsersPurePage } from '@/domain-components/modules/identity/modules/user/pages/UsersPurePage';
import {
    activity,
    disable as disableUser,
    enable as enableUser,
    erase as eraseUser,
    invite,
    setAdmin,
} from '@/domain-components/modules/identity/modules/user/generated/actions/handlers/web';
import { personFactorsPage } from '@/domain-components/modules/identity/modules/authentication/modules/factor/generated/actions/handlers/web';
import type { IdentityUserUsers } from '@/domain-components/modules/identity/modules/user/generated/pages';

const environment = useComponentEnvironment();
const props = defineProps<IdentityUserUsers>();
// The trail above the page (Settings first) is the way back; the page's own header says its name.
defineOptions({
    layout: (props: IdentityUserUsers) => [
        AppLayout,
        { title: props.breadcrumbs.at(-1)?.label ?? '', breadcrumbs: props.breadcrumbs, titleInBar: false },
    ],
});

const inviting = ref(false);
const form = useForm({ name: '', email: '', make_admin: false });
// What the server refused last time is not shown again when the dialog is opened anew.
watch(inviting, (open) => {
    if (open) form.clearErrors();
});
function sendInvitation(values: { name: string; email: string; make_admin: boolean }) {
    form.name = values.name;
    form.email = values.email;
    form.make_admin = values.make_admin;
    // A refusal stays at the field with the dialog open; an invitation that is sent closes it.
    form.post(invite().url, { onSuccess: () => (inviting.value = false) });
}
</script>

<template>
    <UsersPurePage
        v-bind="props"
        v-model:inviting="inviting"
        :component-environment="environment"
        :errors="form.errors"
        :processing="form.processing"
        @invite="sendInvitation"
        @set-admin="(id, makeAdmin) => router.visit(setAdmin(id), { data: { make_admin: makeAdmin } })"
        @disable="(id) => router.visit(disableUser(id))"
        @enable="(id) => router.visit(enableUser(id))"
        @erase="(id) => router.visit(eraseUser(id))"
        @two-factor="(id) => router.visit(personFactorsPage(id))"
        @activity="(id) => router.visit(activity(id))"
    />
</template>
