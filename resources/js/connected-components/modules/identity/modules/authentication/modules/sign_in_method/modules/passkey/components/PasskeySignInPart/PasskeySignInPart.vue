<script setup lang="ts">
import { onBeforeUnmount, onMounted } from 'vue';
import { router } from '@inertiajs/vue3';
import { postJson } from '@/connected-components/modules/identity/modules/authentication/factorRequests';
import {
    assertionBody,
    requestOptions,
} from '@/domain-components/modules/identity/modules/authentication/modules/factor/modules/passkey/lib/webauthn';
import type { SignInPartProps } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/lib/signInPart';
import { PasskeySignInPart as PurePasskeySignInPart } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/modules/passkey/components/PasskeySignInPart';
import {
    options as passkeyOptions,
    signIn as passkeySignIn,
} from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/modules/passkey/generated/actions/handlers/web';

/**
 * The connected twin of the passkey's part of the sign-in page. The button asks for a passkey. Where the browser can, the passkey is also offered inside the
 * email field (a conditional request): nothing is shown when it is not used, and the request is dropped when the button is pressed or the form is sent.
 */
const props = defineProps<SignInPartProps<Record<string, never>>>();
let pending: AbortController | null = null;

/** Asks the server for options, the browser for a passkey (conditionally or not), and signs in with the answer. A failure of the conditional request is silent. */
async function useAPasskeyHere(conditional: boolean) {
    pending?.abort();
    const controller = new AbortController();
    pending = controller;
    const options = await postJson<Parameters<typeof requestOptions>[0]>(passkeyOptions().url, {});
    if (!options.ok || !options.data || controller.signal.aborted) return;
    const wanted = requestOptions(options.data);
    let credential: PublicKeyCredential | null = null;
    try {
        credential = (await navigator.credentials.get({
            publicKey: wanted.publicKey as unknown as PublicKeyCredentialRequestOptions,
            ...(conditional ? { mediation: 'conditional' as CredentialMediationRequirement } : {}),
            signal: controller.signal,
        })) as PublicKeyCredential | null;
    } catch {
        return;
    }
    if (!credential || controller.signal.aborted) return;
    const response = credential.response as AuthenticatorAssertionResponse;
    const answer = await postJson<{ to: string }>(
        passkeySignIn().url,
        assertionBody({
            id: credential.id,
            response: {
                clientDataJSON: response.clientDataJSON,
                authenticatorData: response.authenticatorData,
                signature: response.signature,
                userHandle: response.userHandle,
            },
        }),
    );
    if (answer.ok && answer.data) router.visit(answer.data.to);
}

const stopWhenTheFormIsSent = () => pending?.abort();

onMounted(async () => {
    const supported =
        typeof PublicKeyCredential !== 'undefined' &&
        typeof PublicKeyCredential.isConditionalMediationAvailable === 'function' &&
        (await PublicKeyCredential.isConditionalMediationAvailable());
    if (!supported) return;
    document.addEventListener('submit', stopWhenTheFormIsSent, true);
    void useAPasskeyHere(true);
});
onBeforeUnmount(() => {
    document.removeEventListener('submit', stopWhenTheFormIsSent, true);
    pending?.abort();
});
</script>

<template>
    <PurePasskeySignInPart v-bind="props" @press="useAPasskeyHere(false)" />
</template>
