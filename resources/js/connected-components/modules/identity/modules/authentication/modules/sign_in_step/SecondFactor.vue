<script setup lang="ts">
import { ref } from 'vue';
import { router } from '@inertiajs/vue3';
import { useComponentEnvironment } from '@/stock-components/lib/componentEnvironment';
import PublicLayout from '@/connected-components/modules/web_shell/modules/public/components/PublicLayout.vue';
import {
    makeAPasskey,
    postJson,
    useAPasskey,
    useWaitingForAPasskey,
} from '@/connected-components/modules/identity/modules/authentication/factorRequests';
import { useRequestInFlight } from '@/connected-components/modules/identity/modules/authentication/useRequestInFlight';
import { SecondFactorPurePage } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_step/modules/second_factor/pages/SecondFactorPurePage';
import type { AuthenticatorSetupShown } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_step/modules/second_factor/pages/SecondFactorPurePage/SecondFactorPurePage.vue';
import {
    secondFactorChallenge,
    secondFactorPasskeyComplete,
    secondFactorPasskeyOptions,
    secondFactorSetup,
    secondFactorSetupConfirm,
    secondFactorVerify,
} from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_step/modules/second_factor/generated/actions/handlers/web';
import type { FactorKind } from '@/domain-components/modules/identity/modules/authentication/modules/factor/generated/pages';
import type { IdentityAuthenticationSignInStepSecondFactor } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_step/generated/pages';

const environment = useComponentEnvironment();
const props = defineProps<IdentityAuthenticationSignInStepSecondFactor>();
defineOptions({ layout: [PublicLayout] });

const authenticatorSetup = ref<AuthenticatorSetupShown | null>(null);
const emailCodeSent = ref(false);
const { processing, visitOptions, markProcessingWhile } = useRequestInFlight();
const problem = ref<'did_not_work' | 'cannot_set_up' | null>(null);

const { waiting: passkeyWaiting, cancel: cancelPasskey, run } = useWaitingForAPasskey();

async function finish(answer: { ok: boolean; data: { to?: string } | null; stopped?: string }) {
    if (answer.ok && answer.data?.to) {
        router.visit(answer.data.to);
        return;
    }
    // Pressing Cancel is not an error: nothing is said, and the person can try again.
    problem.value = answer.stopped === 'cancelled' ? null : 'did_not_work';
}

async function beginSetup(kind: FactorKind) {
    await markProcessingWhile(() => requestSetup(kind));
}

async function requestSetup(kind: FactorKind) {
    if (kind === 'authenticator_code') {
        const answer = await postJson<AuthenticatorSetupShown>(secondFactorSetup().url, { kind });
        authenticatorSetup.value = answer.data;
        problem.value = answer.ok ? null : 'cannot_set_up';
    } else {
        const answer = await postJson(secondFactorSetup().url, { kind });
        emailCodeSent.value = answer.ok;
    }
}

const passkeyRoutes = () => ({
    optionsUrl: secondFactorPasskeyOptions().url,
    completeUrl: secondFactorPasskeyComplete().url,
});

async function usePasskey() {
    await finish(
        await run((how) =>
            useAPasskey(passkeyRoutes(), { purpose: 'verify' }, (assertion) => ({ purpose: 'verify', assertion }), how),
        ),
    );
}

async function setUpPasskey(name: string) {
    await finish(
        await run((how) =>
            makeAPasskey(
                passkeyRoutes(),
                { purpose: 'setup' },
                (registration) => ({ purpose: 'setup', name, registration }),
                how,
            ),
        ),
    );
}
</script>

<template>
    <SecondFactorPurePage
        v-bind="props"
        :component-environment="environment"
        :authenticator-setup="authenticatorSetup"
        :email-code-sent="emailCodeSent"
        :problem="problem"
        :passkey-waiting="passkeyWaiting"
        :processing="processing"
        @send="(kind) => router.visit(secondFactorChallenge(), { data: { kind }, ...visitOptions })"
        @verify="(kind, code) => router.visit(secondFactorVerify(), { data: { kind, code }, ...visitOptions })"
        @setup-begin="beginSetup"
        @setup-confirm="
            (kind, code) => router.visit(secondFactorSetupConfirm(), { data: { kind, code }, ...visitOptions })
        "
        @passkey="usePasskey"
        @passkey-setup="setUpPasskey"
        @cancel-passkey="cancelPasskey"
    />
</template>
