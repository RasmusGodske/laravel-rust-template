<script setup lang="ts">
import { ref } from 'vue';
import { router } from '@inertiajs/vue3';
import { useComponentEnvironment } from '@/stock-components/lib/componentEnvironment';
import { useTranslate } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_step/modules/second_factor/generated/translations';
import PublicLayout from '@/connected-components/modules/web_shell/modules/public/components/PublicLayout.vue';
import {
    makeAPasskey,
    postJson,
    useAPasskey,
} from '@/connected-components/modules/identity/modules/authentication/factorRequests';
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
const t = useTranslate(() => environment);
const props = defineProps<IdentityAuthenticationSignInStepSecondFactor>();
defineOptions({ layout: [PublicLayout] });

const authenticatorSetup = ref<AuthenticatorSetupShown | null>(null);
const emailCodeSent = ref(false);
const message = ref<string | null>(null);

async function finish(answer: { ok: boolean; data: { to?: string } | null }) {
    if (answer.ok && answer.data?.to) {
        router.visit(answer.data.to);
        return;
    }
    message.value = t('identity-authentication-sign-in-step-second-factor-second-factor-verify-that-did-not-work-try');
}

async function beginSetup(kind: FactorKind) {
    if (kind === 'authenticator_code') {
        const answer = await postJson<AuthenticatorSetupShown>(secondFactorSetup().url, { kind });
        authenticatorSetup.value = answer.data;
        message.value = answer.ok
            ? null
            : t('identity-authentication-sign-in-step-second-factor-second-factor-setup-that-cannot-be-set-up');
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
        await useAPasskey(passkeyRoutes(), { purpose: 'verify' }, (assertion) => ({ purpose: 'verify', assertion })),
    );
}

async function setUpPasskey(name: string) {
    await finish(
        await makeAPasskey(passkeyRoutes(), { purpose: 'setup' }, (registration) => ({
            purpose: 'setup',
            name,
            registration,
        })),
    );
}
</script>

<template>
    <SecondFactorPurePage
        v-bind="props"
        :component-environment="environment"
        :authenticator-setup="authenticatorSetup"
        :email-code-sent="emailCodeSent"
        :message="message"
        @send="(kind) => router.visit(secondFactorChallenge(), { data: { kind } })"
        @verify="(kind, code) => router.visit(secondFactorVerify(), { data: { kind, code } })"
        @setup-begin="beginSetup"
        @setup-confirm="(kind, code) => router.visit(secondFactorSetupConfirm(), { data: { kind, code } })"
        @passkey="usePasskey"
        @passkey-setup="setUpPasskey"
    />
</template>
