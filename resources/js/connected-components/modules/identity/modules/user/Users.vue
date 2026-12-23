<script setup lang="ts">
import { useComponentEnvironment } from '@/stock-components/lib/componentEnvironment';
import { router } from '@inertiajs/vue3';
import AdminLayout from '@/connected-components/modules/web_shell/modules/admin/components/AdminLayout.vue';
import { UsersPurePage } from '@/domain-components/modules/identity/modules/user/pages/UsersPurePage';
import {
    activity,
    create,
    disable as disableUser,
    enable as enableUser,
    erase as eraseUser,
    setAdmin,
} from '@/domain-components/modules/identity/modules/user/generated/actions/handlers/web';
import { personFactorsPage } from '@/domain-components/modules/identity/modules/authentication/modules/factor/generated/actions/handlers/web';
import type { IdentityUserUsers } from '@/domain-components/modules/identity/modules/user/generated/pages';

const environment = useComponentEnvironment();
const props = defineProps<IdentityUserUsers>();
// A list page's own header says its name, so the top bar says nothing: no trail above it, no second title.
defineOptions({
    layout: (props: IdentityUserUsers) => [
        AdminLayout,
        { title: props.breadcrumbs.at(-1)?.label ?? '', breadcrumbs: [], titleInBar: false },
    ],
});
</script>

<template>
    <UsersPurePage
        v-bind="props"
        :component-environment="environment"
        @invite="router.visit(create())"
        @set-admin="(id, makeAdmin) => router.visit(setAdmin(id), { data: { make_admin: makeAdmin } })"
        @disable="(id) => router.visit(disableUser(id))"
        @enable="(id) => router.visit(enableUser(id))"
        @erase="(id) => router.visit(eraseUser(id))"
        @two-factor="(id) => router.visit(personFactorsPage(id))"
        @activity="(id) => router.visit(activity(id))"
    />
</template>
