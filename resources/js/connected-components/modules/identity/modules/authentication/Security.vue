<script setup lang="ts">
import { ref } from 'vue';
import { useComponentEnvironment } from '@/stock-components/lib/componentEnvironment';
import { useTranslate } from '@/domain-components/modules/identity/modules/authentication/generated/translations';
import { router } from '@inertiajs/vue3';
import AppLayout from '@/connected-components/modules/web_shell/modules/app/components/AppLayout.vue';
import {
    makeAPasskey,
    postJson,
    useAPasskey,
} from '@/connected-components/modules/identity/modules/authentication/factorRequests';
import { SecurityPurePage } from '@/domain-components/modules/identity/modules/authentication/pages/SecurityPurePage';
import {
    createToken,
    revokeMcpApp,
    revokeSession,
    revokeToken,
} from '@/domain-components/modules/identity/modules/authentication/generated/actions/handlers/web';
import {
    renameFactor,
    retireFactor,
    verifyChallenge,
    verifyCode,
} from '@/domain-components/modules/identity/modules/authentication/modules/factor/generated/actions/handlers/web';
import {
    beginSetup as beginAuthenticatorSetup,
    confirmSetup as confirmAuthenticatorSetup,
} from '@/domain-components/modules/identity/modules/authentication/modules/factor/modules/authenticator_code/generated/actions/handlers/web';
import {
    beginSetup as beginEmailCodeSetup,
    confirmSetup as confirmEmailCodeSetup,
} from '@/domain-components/modules/identity/modules/authentication/modules/factor/modules/email_code/generated/actions/handlers/web';
import { setUp as setUpEmailLink } from '@/domain-components/modules/identity/modules/authentication/modules/factor/modules/email_link/generated/actions/handlers/web';
import {
    beginSetup as beginPasskeySetup,
    beginVerification as beginPasskeyVerification,
    confirmSetup as confirmPasskeySetup,
    confirmVerification as confirmPasskeyVerification,
} from '@/domain-components/modules/identity/modules/authentication/modules/factor/modules/passkey/generated/actions/handlers/web';
import type { FactorKind } from '@/domain-components/modules/identity/modules/authentication/modules/factor/generated/pages';
import type { IdentityAuthenticationSecurity } from '@/domain-components/modules/identity/modules/authentication/generated/pages';

type AuthenticatorSetup = { otpauth_uri: string; secret: string; qr_svg: string };

const environment = useComponentEnvironment();
const t = useTranslate(() => environment);
const props = defineProps<IdentityAuthenticationSecurity>();
defineOptions({
    layout: (props: IdentityAuthenticationSecurity) => [
        AppLayout,
        { title: props.breadcrumbs.at(-1)?.label ?? '', breadcrumbs: props.breadcrumbs },
    ],
});

const authenticatorSetup = ref<AuthenticatorSetup | null>(null);
const emailCodeSent = ref(false);
const message = ref<string | null>(null);

async function beginSetup(kind: FactorKind) {
    if (kind === 'authenticator_code') {
        const answer = await postJson<AuthenticatorSetup>(beginAuthenticatorSetup().url);
        authenticatorSetup.value = answer.data;
        message.value = answer.ok ? null : t('identity-authentication-security-verify-first');
    } else if (kind === 'email_code') {
        emailCodeSent.value = (await postJson(beginEmailCodeSetup().url)).ok;
    }
}

function confirmSetup(kind: FactorKind, code: string) {
    const route = kind === 'authenticator_code' ? confirmAuthenticatorSetup() : confirmEmailCodeSetup();
    router.visit(route, { data: { code } });
}

async function addPasskey(name: string) {
    const answer = await makeAPasskey(
        { optionsUrl: beginPasskeySetup().url, completeUrl: confirmPasskeySetup().url },
        {},
        (registration) => ({ name, credential: registration }),
    );
    message.value = answer.ok ? null : t('identity-authentication-security-did-not-work');
    if (answer.ok) router.reload();
}

async function verifyWithPasskey() {
    const answer = await useAPasskey(
        { optionsUrl: beginPasskeyVerification().url, completeUrl: confirmPasskeyVerification().url },
        {},
        (assertion) => assertion,
    );
    message.value = answer.ok ? null : t('identity-authentication-security-did-not-work');
    if (answer.ok) router.reload();
}
</script>

<template>
    <SecurityPurePage
        v-bind="props"
        :component-environment="environment"
        :authenticator-setup="authenticatorSetup"
        :email-code-sent="emailCodeSent"
        :message="message"
        @revoke-session="(id) => router.visit(revokeSession(id))"
        @revoke-token="(id) => router.visit(revokeToken(id))"
        @revoke-mcp-app="(id) => router.visit(revokeMcpApp(id))"
        @create-token="
            (name, expiresInDays) => router.visit(createToken(), { data: { name, expires_in_days: expiresInDays } })
        "
        @rename-factor="(id, name) => router.visit(renameFactor(id), { data: { name } })"
        @retire-factor="(id) => router.visit(retireFactor(id))"
        @begin-setup="beginSetup"
        @confirm-setup="confirmSetup"
        @set-up-email-link="router.visit(setUpEmailLink())"
        @add-passkey="addPasskey"
        @send-verification="(kind) => router.visit(verifyChallenge(), { data: { kind } })"
        @verify="(kind, code) => router.visit(verifyCode(), { data: { kind, code } })"
        @verify-with-passkey="verifyWithPasskey"
    />
</template>
