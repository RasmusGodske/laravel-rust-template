<script setup lang="ts">
import { useComponentEnvironment } from '@/stock-components/lib/componentEnvironment';
import { router } from '@inertiajs/vue3';
import AppLayout from '@/connected-components/modules/web_shell/modules/app/components/AppLayout.vue';
import { SecurityPurePage } from '@/domain-components/modules/identity/modules/authentication/pages/SecurityPurePage';
import {
    createToken,
    revokeMcpApp,
    revokeSession,
    revokeToken,
} from '@/domain-components/modules/identity/modules/authentication/generated/actions/handlers/web';
import type { IdentityAuthenticationSecurity } from '@/domain-components/modules/identity/modules/authentication/generated/pages';

const environment = useComponentEnvironment();
const props = defineProps<IdentityAuthenticationSecurity>();
defineOptions({
    layout: (props: IdentityAuthenticationSecurity) => [
        AppLayout,
        { title: 'Security', breadcrumbs: props.breadcrumbs },
    ],
});
</script>

<template>
    <SecurityPurePage
        v-bind="props"
        :component-environment="environment"
        @revoke-session="(id) => router.visit(revokeSession(id))"
        @revoke-token="(id) => router.visit(revokeToken(id))"
        @revoke-mcp-app="(id) => router.visit(revokeMcpApp(id))"
        @create-token="
            (name, expiresInDays) => router.visit(createToken(), { data: { name, expires_in_days: expiresInDays } })
        "
    />
</template>
