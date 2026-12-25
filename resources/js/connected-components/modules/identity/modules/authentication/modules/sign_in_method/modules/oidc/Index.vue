<script setup lang="ts">
import { useComponentEnvironment } from '@/stock-components/lib/componentEnvironment';
import { router, usePage } from '@inertiajs/vue3';
import AppLayout from '@/connected-components/modules/web_shell/modules/app/components/AppLayout.vue';
import { OidcIndexPurePage } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/modules/oidc/pages/OidcIndexPurePage';
import { updateSettings } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/modules/oidc/generated/actions/handlers/web';
import type { IdentityAuthenticationSignInMethodOidcIndex } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/modules/oidc/generated/pages';

const environment = useComponentEnvironment();
const props = defineProps<IdentityAuthenticationSignInMethodOidcIndex>();
const page = usePage();
function goStraight(on: boolean) {
    // A refusal is shown beside the switch (the server answers with the field's message).
    router.put(updateSettings().url, { go_straight: on ? 'true' : 'false' }, { preserveScroll: true });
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
    <OidcIndexPurePage
        v-bind="props"
        :errors="page.props.errors"
        :component-environment="environment"
        @go-straight="goStraight"
    />
</template>
