<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue';
import { router } from '@inertiajs/vue3';
import { useAPasskey } from '@/connected-components/modules/identity/modules/authentication/factorRequests';
import type { SignInPartProps } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/lib/signInPart';
import { PasskeySignInPart as PurePasskeySignInPart } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/modules/passkey/components/PasskeySignInPart';
import {
    options as passkeyOptions,
    signIn as passkeySignIn,
} from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/modules/passkey/generated/actions/handlers/web';
import { useTranslate } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/modules/passkey/generated/translations';

/**
 * The connected twin of the passkey's part of the sign-in page. The button asks for a passkey, and a failure is said at the button. Where the browser can, the
 * passkey is also offered inside the email field (a conditional request): nothing is said when it is not used, and the request is dropped when the button is
 * pressed or the form is sent.
 */
const props = defineProps<SignInPartProps<Record<string, never>>>();
const t = useTranslate(() => props.componentEnvironment);
const failureMessage = ref('');
let pending: AbortController | null = null;

async function signInWithAPasskey(conditional: boolean) {
    pending?.abort();
    const controller = new AbortController();
    pending = controller;
    failureMessage.value = '';
    const answer = await useAPasskey<{ to: string }>(
        { optionsUrl: passkeyOptions().url, completeUrl: passkeySignIn().url },
        {},
        (assertion) => assertion,
        { conditional, signal: controller.signal },
    );
    if (answer.ok && answer.data) router.visit(answer.data.to);
    else if (!conditional && !controller.signal.aborted)
        failureMessage.value = t('identity-authentication-sign-in-method-passkey-sign-in-part-did-not-work');
}

const stopWhenTheFormIsSent = () => pending?.abort();

onMounted(async () => {
    const supported =
        typeof PublicKeyCredential !== 'undefined' &&
        typeof PublicKeyCredential.isConditionalMediationAvailable === 'function' &&
        (await PublicKeyCredential.isConditionalMediationAvailable());
    if (!supported) return;
    document.addEventListener('submit', stopWhenTheFormIsSent, true);
    void signInWithAPasskey(true);
});
onBeforeUnmount(() => {
    document.removeEventListener('submit', stopWhenTheFormIsSent, true);
    pending?.abort();
});
</script>

<template>
    <PurePasskeySignInPart v-bind="props" :failure-message="failureMessage" @press="signInWithAPasskey(false)" />
</template>
