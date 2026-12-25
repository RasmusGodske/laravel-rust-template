<script setup lang="ts">
import { useGuestSend } from './useGuestSend';
import { useComponentEnvironment } from '@/stock-components/lib/componentEnvironment';
import { router } from '@inertiajs/vue3';
import { useAPasskey } from '@/connected-components/modules/identity/modules/authentication/factorRequests';
import PublicLayout from '@/connected-components/modules/web_shell/modules/public/components/PublicLayout.vue';
import { SignInPurePage } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/pages/SignInPurePage';
import { signUpPage } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/generated/actions/handlers/web';
import {
    forgot,
    signIn,
} from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/modules/password/generated/actions/handlers/web';
import { request } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/modules/magic_link/generated/actions/handlers/web';
import {
    options as passkeyOptions,
    signIn as passkeySignIn,
} from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/modules/passkey/generated/actions/handlers/web';
import type { IdentityAuthenticationSignInMethodSignIn } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/generated/pages';

/** A method's button leads to another site or to a server redirect: a whole page load, not an Inertia visit. */
function loadWholePage(href: string) {
    window.location.href = href;
}

const environment = useComponentEnvironment();
const { send, answerCount } = useGuestSend();
const props = defineProps<IdentityAuthenticationSignInMethodSignIn>();
defineOptions({ layout: [PublicLayout] });

async function signInWithPasskey() {
    const answer = await useAPasskey<{ to: string }>(
        { optionsUrl: passkeyOptions().url, completeUrl: passkeySignIn().url },
        {},
        (assertion) => assertion,
    );
    if (answer.ok && answer.data) router.visit(answer.data.to);
}
</script>

<template>
    <SignInPurePage
        v-bind="props"
        :component-environment="environment"
        :answer-count="answerCount"
        @password="(email, password) => send(signIn(), { email, password })"
        @magic-link="(email) => send(request(), { email })"
        @forgot-password="(email) => send(forgot(), { email })"
        @method="loadWholePage"
        @passkey="signInWithPasskey"
        @sign-up="router.visit(signUpPage())"
    />
</template>
