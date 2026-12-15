<script setup lang="ts">
import { useComponentEnvironment } from '@/stock-components/lib/componentEnvironment';
import { router } from '@inertiajs/vue3';
import AppLayout from '@/connected-components/modules/web_shell/modules/app/components/AppLayout.vue';
import { PhonesPurePage } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/modules/device_key/pages/PhonesPurePage';
import { revokePhone } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/modules/device_key/generated/actions/handlers/web';
import type { IdentityAuthenticationSignInMethodDeviceKeyPhones } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/modules/device_key/generated/pages';

const environment = useComponentEnvironment();
const props = defineProps<IdentityAuthenticationSignInMethodDeviceKeyPhones>();
defineOptions({
    layout: (props: IdentityAuthenticationSignInMethodDeviceKeyPhones) => [
        AppLayout,
        { title: 'Your phones', breadcrumbs: props.breadcrumbs },
    ],
});
</script>

<template>
    <PhonesPurePage
        v-bind="props"
        :component-environment="environment"
        @revoke="(id) => router.visit(revokePhone(id))"
    />
</template>
