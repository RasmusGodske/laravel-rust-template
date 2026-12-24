<script setup lang="ts">
import { useComponentEnvironment } from '@/stock-components/lib/componentEnvironment';
import { useForm } from '@inertiajs/vue3';
import AppLayout from '@/connected-components/modules/web_shell/modules/app/components/AppLayout.vue';
import { OidcNewPurePage } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/modules/oidc/pages/OidcNewPurePage';
import { store } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/modules/oidc/generated/actions/handlers/web';
import type { IdentityAuthenticationSignInMethodOidcNew } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/modules/oidc/generated/pages';

const environment = useComponentEnvironment();
const props = defineProps<IdentityAuthenticationSignInMethodOidcNew>();
const form = useForm<Record<string, string | boolean>>({});

function save(values: Record<string, string | boolean>) {
    form.transform(() => values).post(store().url);
}

// The trail above the page is the way back; the page's own header says its name.
defineOptions({
    layout: (props: IdentityAuthenticationSignInMethodOidcNew) => [
        AppLayout,
        { title: props.breadcrumbs.at(-1)?.label ?? '', breadcrumbs: props.breadcrumbs, titleInBar: false },
    ],
});
</script>

<template>
    <OidcNewPurePage
        v-bind="props"
        :errors="form.errors"
        :processing="form.processing"
        :component-environment="environment"
        @save="save"
    />
</template>
