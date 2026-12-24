<script setup lang="ts">
import { useComponentEnvironment } from '@/stock-components/lib/componentEnvironment';
import { router } from '@inertiajs/vue3';
import AppLayout from '@/connected-components/modules/web_shell/modules/app/components/AppLayout.vue';
import { ServiceAccountsPurePage } from '@/domain-components/modules/identity/modules/service_account/pages/ServiceAccountsPurePage';
import {
    create,
    disable as disableServiceAccount,
    enable as enableServiceAccount,
} from '@/domain-components/modules/identity/modules/service_account/generated/actions/handlers/web';
import { createServiceAccountToken } from '@/domain-components/modules/identity/modules/api_token/generated/actions/handlers/web';
import type { IdentityServiceAccountServiceAccounts } from '@/domain-components/modules/identity/modules/service_account/generated/pages';

const environment = useComponentEnvironment();
const props = defineProps<IdentityServiceAccountServiceAccounts>();
// The trail above the page (Settings first) is the way back; the page's own header says its name.
defineOptions({
    layout: (props: IdentityServiceAccountServiceAccounts) => [
        AppLayout,
        { title: props.breadcrumbs.at(-1)?.label ?? '', breadcrumbs: props.breadcrumbs, titleInBar: false },
    ],
});
</script>

<template>
    <ServiceAccountsPurePage
        v-bind="props"
        :component-environment="environment"
        @create="router.visit(create())"
        @disable="(id) => router.visit(disableServiceAccount(id))"
        @enable="(id) => router.visit(enableServiceAccount(id))"
        @create-token="
            (id, name, days) => router.visit(createServiceAccountToken(id), { data: { name, expires_in_days: days } })
        "
    />
</template>
