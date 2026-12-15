<script setup lang="ts">
import { useComponentEnvironment } from '@/stock-components/lib/componentEnvironment';
import { router } from '@inertiajs/vue3';
import MobileLayout from '@/connected-components/modules/web_shell/modules/mobile/components/MobileLayout.vue';
import { MobileSignInPurePage } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/pages/MobileSignInPurePage';
import { mobileSignIn } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/modules/password/generated/actions/handlers/web';
import type { IdentityAuthenticationSignInMethodMobileSignIn } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/generated/pages';

const environment = useComponentEnvironment();
const props = defineProps<IdentityAuthenticationSignInMethodMobileSignIn>();

defineOptions({
    layout: (props: IdentityAuthenticationSignInMethodMobileSignIn) => [
        MobileLayout,
        { title: props.breadcrumbs.at(-1)?.label ?? '' },
    ],
});
</script>

<template>
    <MobileSignInPurePage
        v-bind="props"
        :component-environment="environment"
        @password="(email, password) => router.visit(mobileSignIn(), { data: { email, password } })"
    />
</template>
