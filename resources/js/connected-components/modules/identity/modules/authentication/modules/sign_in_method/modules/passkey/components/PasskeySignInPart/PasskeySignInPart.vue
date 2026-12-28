<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue';
import { router } from '@inertiajs/vue3';
import {
    useAPasskey,
    useWaitingForAPasskey,
} from '@/connected-components/modules/identity/modules/authentication/factorRequests';
import type { SignInPartProps } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/lib/signInPart';
import { PasskeySignInPart as PurePasskeySignInPart } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/modules/passkey/components/PasskeySignInPart';
import {
    options as passkeyOptions,
    signIn as passkeySignIn,
} from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/modules/passkey/generated/actions/handlers/web';

/**
 * The connected twin of the passkey's part of the sign-in page. The button asks for a passkey, and a failure is said at the button. Where the browser can, the
 * passkey is also offered inside the email field (a conditional request): nothing is said when it is not used, and the request is dropped when the button is
 * pressed or the form is sent.
 */
const props = defineProps<SignInPartProps<Record<string, never>>>();
const failed = ref(false);
const { waiting, cancel, run } = useWaitingForAPasskey();
let offered: AbortController | null = null;

/** The passkey offered inside the email field: asked for nothing, said nothing about when it is not used, dropped when the button is pressed or the form is sent. */
async function offerInTheField() {
    offered?.abort();
    const controller = new AbortController();
    offered = controller;
    const answer = await useAPasskey<{ to: string }>(
        { optionsUrl: passkeyOptions().url, completeUrl: passkeySignIn().url },
        {},
        (assertion) => assertion,
        { conditional: true, signal: controller.signal },
    );
    if (answer.ok && answer.data) router.visit(answer.data.to);
}

/** The button: the request waits with a Cancel, comes back whatever the person does, and the offer in the field is back when it did not sign them in. */
async function signInWithAPasskey() {
    offered?.abort();
    failed.value = false;
    const answer = await run((how) =>
        useAPasskey<{ to: string }>(
            { optionsUrl: passkeyOptions().url, completeUrl: passkeySignIn().url },
            {},
            (assertion) => assertion,
            how,
        ),
    );
    if (answer.ok && answer.data) return router.visit(answer.data.to);
    // Cancelling is not an error: only a refusal, a time that ran out or a server's no is said.
    failed.value = answer.stopped !== 'cancelled';
    if (supported.value) void offerInTheField();
}

const supported = ref(false);
const stopWhenTheFormIsSent = () => offered?.abort();

onMounted(async () => {
    const isSupported =
        typeof PublicKeyCredential !== 'undefined' &&
        typeof PublicKeyCredential.isConditionalMediationAvailable === 'function' &&
        (await PublicKeyCredential.isConditionalMediationAvailable());
    if (!isSupported) return;
    supported.value = true;
    document.addEventListener('submit', stopWhenTheFormIsSent, true);
    void offerInTheField();
});
onBeforeUnmount(() => {
    document.removeEventListener('submit', stopWhenTheFormIsSent, true);
    offered?.abort();
    cancel();
});
</script>

<template>
    <PurePasskeySignInPart
        v-bind="props"
        :failed="failed"
        :waiting="waiting"
        @press="signInWithAPasskey"
        @cancel="cancel"
    />
</template>
