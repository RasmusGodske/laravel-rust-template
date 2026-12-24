<script setup lang="ts">
import { useComponentEnvironment } from '@/stock-components/lib/componentEnvironment';
import { router } from '@inertiajs/vue3';
import AppLayout from '@/connected-components/modules/web_shell/modules/app/components/AppLayout.vue';
import { OidcIndexPurePage } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/modules/oidc/pages/OidcIndexPurePage';
import { updateSettings } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/modules/oidc/generated/actions/handlers/web';
import type { IdentityAuthenticationSignInMethodOidcIndex } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/modules/oidc/generated/pages';

const environment = useComponentEnvironment();
const props = defineProps<IdentityAuthenticationSignInMethodOidcIndex>();
function goStraight(on: boolean) {
    router.put(updateSettings().url, { go_straight: on ? 'true' : 'false' });
}

// The trail above the page is the way back; the page's own header says its name.
defineOptions({
    layout: (props: IdentityAuthenticationSignInMethodOidcIndex) => [
        AppLayout,
        { title: props.breadcrumbs.at(-1)?.label ?? '', breadcrumbs: props.breadcrumbs, titleInBar: false },
    ],
});
</script>

<template>
    <OidcIndexPurePage v-bind="props" :component-environment="environment" @go-straight="goStraight" />
</template>
