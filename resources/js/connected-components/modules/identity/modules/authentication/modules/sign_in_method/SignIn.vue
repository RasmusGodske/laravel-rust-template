<script setup lang="ts">
import { computed } from 'vue';
import { router, usePage } from '@inertiajs/vue3';
import { useComponentEnvironment } from '@/stock-components/lib/componentEnvironment';
import PublicLayout from '@/connected-components/modules/web_shell/modules/public/components/PublicLayout.vue';
import { SignInPurePage } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/pages/SignInPurePage';
import {
    signInNext,
    signInPage,
    signUpPage,
} from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/generated/actions/handlers/web';
import type { IdentityAuthenticationSignInMethodSignIn } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/generated/pages';
import { signInParts } from './signInParts';

const environment = useComponentEnvironment();
const page = usePage();
/** What the server refused at each field. */
const errors = computed(() => (page.props.errors ?? {}) as Record<string, string>);
const props = defineProps<IdentityAuthenticationSignInMethodSignIn>();
defineOptions({ layout: [PublicLayout] });
</script>

<template>
    <SignInPurePage
        v-bind="props"
        :parts="signInParts"
        :errors="errors"
        :component-environment="environment"
        @continue="(email) => router.visit(signInNext(), { data: { email } })"
        @another-email="router.visit(signInPage(), { data: { email: '' } })"
        @sign-up="router.visit(signUpPage())"
    />
</template>
