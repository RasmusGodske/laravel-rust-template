<script setup lang="ts">
import { useComponentEnvironment } from '@/stock-components/lib/componentEnvironment';
import { useForm } from '@inertiajs/vue3';
import AppLayout from '@/connected-components/modules/web_shell/modules/app/components/AppLayout.vue';
import { SignInSettingShowPurePage } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_setting/pages/SignInSettingShowPurePage';
import { update } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_setting/generated/actions/handlers/web';
import type { IdentityAuthenticationSignInSettingShow } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_setting/generated/pages';

const environment = useComponentEnvironment();
const props = defineProps<IdentityAuthenticationSignInSettingShow>();
const form = useForm<Record<string, string>>({});
// The trail above the page (Settings first) is the way back; the page's own header says its name.
defineOptions({
    layout: (props: IdentityAuthenticationSignInSettingShow) => [
        AppLayout,
        { title: props.breadcrumbs.at(-1)?.label ?? '', breadcrumbs: props.breadcrumbs, titleInBar: false },
    ],
});

function save(values: Record<string, string>) {
    form.transform(() => values).put(update().url);
}
</script>

<template>
    <SignInSettingShowPurePage
        v-bind="props"
        :errors="form.errors"
        :processing="form.processing"
        :component-environment="environment"
        @save="save"
    />
</template>
