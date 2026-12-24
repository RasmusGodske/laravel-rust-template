<script setup lang="ts">
import { useComponentEnvironment } from '@/stock-components/lib/componentEnvironment';
import { useForm } from '@inertiajs/vue3';
import AppLayout from '@/connected-components/modules/web_shell/modules/app/components/AppLayout.vue';
import { OidcShowPurePage } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/modules/oidc/pages/OidcShowPurePage';
import {
    update,
    destroy,
} from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/modules/oidc/generated/actions/handlers/web';
import type { IdentityAuthenticationSignInMethodOidcShow } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/modules/oidc/generated/pages';

const environment = useComponentEnvironment();
const props = defineProps<IdentityAuthenticationSignInMethodOidcShow>();
const form = useForm<Record<string, string | boolean>>({});

function save(values: Record<string, string | boolean>) {
    form.transform(() => values).put(update(props.provider.key).url);
}

function remove() {
    form.delete(destroy(props.provider.key).url);
}

// The trail above the page is the way back; the page's own header says its name.
defineOptions({
    layout: (props: IdentityAuthenticationSignInMethodOidcShow) => [
        AppLayout,
        { title: props.breadcrumbs.at(-1)?.label ?? '', breadcrumbs: props.breadcrumbs, titleInBar: false },
    ],
});
</script>

<template>
    <OidcShowPurePage
        v-bind="props"
        :errors="form.errors"
        :processing="form.processing"
        :component-environment="environment"
        @save="save"
        @remove="remove"
    />
</template>
