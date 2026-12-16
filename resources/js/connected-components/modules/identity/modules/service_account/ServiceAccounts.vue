<script setup lang="ts">
import { useComponentEnvironment } from '@/stock-components/lib/componentEnvironment';
import { router } from '@inertiajs/vue3';
import AdminLayout from '@/connected-components/modules/web_shell/modules/admin/components/AdminLayout.vue';
import { ServiceAccountsPurePage } from '@/domain-components/modules/identity/modules/service_account/pages/ServiceAccountsPurePage';
import {
    create as createServiceAccount,
    disable as disableServiceAccount,
    enable as enableServiceAccount,
} from '@/domain-components/modules/identity/modules/service_account/generated/actions/handlers/web';
import { createServiceAccountToken } from '@/domain-components/modules/identity/modules/api_token/generated/actions/handlers/web';
import type { IdentityServiceAccountServiceAccounts } from '@/domain-components/modules/identity/modules/service_account/generated/pages';

const environment = useComponentEnvironment();
const props = defineProps<IdentityServiceAccountServiceAccounts>();
defineOptions({
    layout: (props: IdentityServiceAccountServiceAccounts) => [
        AdminLayout,
        { title: props.breadcrumbs.at(-1)?.label ?? '', breadcrumbs: props.breadcrumbs },
    ],
});
</script>

<template>
    <ServiceAccountsPurePage
        v-bind="props"
        :component-environment="environment"
        @create="(name) => router.visit(createServiceAccount(), { data: { name } })"
        @disable="(id) => router.visit(disableServiceAccount(id))"
        @enable="(id) => router.visit(enableServiceAccount(id))"
        @create-token="
            (id, name, days) => router.visit(createServiceAccountToken(id), { data: { name, expires_in_days: days } })
        "
    />
</template>
