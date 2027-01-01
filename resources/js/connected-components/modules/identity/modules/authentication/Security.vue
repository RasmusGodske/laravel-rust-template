<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue';
import { useToasts } from '@/stock-components/lib/toasts';
import { useComponentEnvironment } from '@/stock-components/lib/componentEnvironment';
import { router, usePage } from '@inertiajs/vue3';
import AppLayout from '@/connected-components/modules/web_shell/modules/app/components/AppLayout.vue';
import {
    makeAPasskey,
    postJson,
    useAPasskey,
    useWaitingForAPasskey,
} from '@/connected-components/modules/identity/modules/authentication/factorRequests';
import { visibleServerProblem } from '@/connected-components/modules/identity/modules/authentication/dismissedProblem';
import { sayRefusalInTheDialog } from '@/connected-components/modules/identity/modules/authentication/sayRefusalInTheDialog';
import { setUpEmailCode } from '@/connected-components/modules/identity/modules/authentication/setUpEmailCode';
import { SecurityPurePage } from '@/domain-components/modules/identity/modules/authentication/pages/SecurityPurePage';
import {
    createToken,
    revokeMcpApp,
    revokeSession,
    revokeToken,
    securityApps,
    securityFactors,
    securitySessions,
    securityTokens,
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
const toasts = useToasts();
const props = defineProps<IdentityAuthenticationSecurity>();
defineOptions({
    layout: (props: IdentityAuthenticationSecurity) => [
        AppLayout,
        { title: props.breadcrumbs.at(-1)?.label ?? '', breadcrumbs: props.breadcrumbs, titleInBar: false },
    ],
    // The shell's shared `problem` (what the server said) arrives as an attribute: it is read from the page, and must not fall through onto the page below.
    inheritAttrs: false,
});

const paths = {
    factors: securityFactors().url,
    sessions: securitySessions().url,
    tokens: securityTokens().url,
    apps: securityApps().url,
};

const page = usePage();
// What the server said did not work (a wrong code) comes once, with the page it redirected to.
// Dismissing it (a dialog opens or closes) hides that message for good: only a new one shows again.
const dismissedServerProblem = ref<string | null>(null);
const serverProblem = computed(() =>
    visibleServerProblem((page.props as { problem?: string | null }).problem ?? null, dismissedServerProblem.value),
);
const processing = ref(false);
const authenticatorSetup = ref<AuthenticatorSetup | null>(null);
const emailCodeSent = ref(false);
const problem = ref<'verify_first' | 'did_not_work' | null>(null);

/** Every request of this page marks it busy, so the dialogs show it and cannot be sent twice. */
function send(route: Parameters<typeof router.visit>[0], options: Parameters<typeof router.visit>[1] = {}) {
    problem.value = null;
    router.visit(route, {
        ...options,
        // A rejected form (a name left empty, a code of the wrong length) says so where it was sent.
        onError: () => (problem.value = 'did_not_work'),
        onStart: () => (processing.value = true),
        // A new answer has come: a dismissal belongs to the answer before it, so the same words arriving again (another wrong code) show again.
        onFinish: () => {
            processing.value = false;
            dismissedServerProblem.value = null;
        },
    });
}

// A refusal the server answers without a page (a wrong authenticator code is a 422) is said in the dialog, not in a window of its own.
const removeHttpExceptionListener = router.on('httpException', (event) =>
    sayRefusalInTheDialog(event, { problem, processing }),
);
onBeforeUnmount(removeHttpExceptionListener);

function dismissProblem(): void {
    problem.value = null;
    dismissedServerProblem.value = (page.props as { problem?: string | null }).problem ?? null;
}

function createApiToken(name: string, expiresInDays: number) {
    send(createToken(), { data: { name, expires_in_days: expiresInDays }, preserveState: true });
}

async function beginSetup(kind: FactorKind) {
    processing.value = true;
    try {
        if (kind === 'authenticator_code') {
            const answer = await postJson<AuthenticatorSetup>(beginAuthenticatorSetup().url);
            authenticatorSetup.value = answer.data;
            problem.value = answer.ok ? null : 'verify_first';
        } else if (kind === 'email_code') {
            await setUpEmailCode(() => postJson(beginEmailCodeSetup().url), { emailCodeSent, problem });
        }
    } finally {
        processing.value = false;
    }
}

function confirmSetup(kind: FactorKind, code: string) {
    const route = kind === 'authenticator_code' ? confirmAuthenticatorSetup() : confirmEmailCodeSetup();
    send(route, { data: { code }, preserveState: true });
}

const { waiting: passkeyWaiting, cancel: cancelPasskey, run } = useWaitingForAPasskey();

async function addPasskey(name: string) {
    processing.value = true;
    const answer = await run((how) =>
        makeAPasskey(
            { optionsUrl: beginPasskeySetup().url, completeUrl: confirmPasskeySetup().url },
            // Where passkeys are a way to sign in, the one made now must be findable with no address typed.
            { discoverable: props.sign_in_methods.some((method) => method.key === 'passkey') },
            (registration) => ({ name, credential: registration }),
            how,
        ),
    );
    processing.value = false;
    // Pressing Cancel is not an error: nothing is said, and the person can try again.
    problem.value = answer.ok || answer.stopped === 'cancelled' ? null : 'did_not_work';
    if (answer.ok) router.reload();
}

async function verifyWithPasskey() {
    processing.value = true;
    const answer = await run((how) =>
        useAPasskey(
            { optionsUrl: beginPasskeyVerification().url, completeUrl: confirmPasskeyVerification().url },
            {},
            (assertion) => assertion,
            how,
        ),
    );
    processing.value = false;
    problem.value = answer.ok || answer.stopped === 'cancelled' ? null : 'did_not_work';
    if (answer.ok) router.reload();
}
</script>

<template>
    <SecurityPurePage
        v-bind="props"
        :component-environment="environment"
        :authenticator-setup="authenticatorSetup"
        :email-code-sent="emailCodeSent"
        :client-problem="problem"
        :server-problem="serverProblem"
        :paths="paths"
        :processing="processing"
        :passkey-waiting="passkeyWaiting"
        @say="(message) => toasts.show(message)"
        @revoke-session="(id) => send(revokeSession(id))"
        @connect-account="(path) => send(path, { method: 'post' })"
        @revoke-token="(id) => send(revokeToken(id))"
        @revoke-mcp-app="(id) => send(revokeMcpApp(id))"
        @create-token="createApiToken"
        @rename-factor="(id, name) => send(renameFactor(id), { data: { name }, preserveState: true })"
        @retire-factor="(id) => send(retireFactor(id))"
        @begin-setup="beginSetup"
        @confirm-setup="confirmSetup"
        @set-up-email-link="send(setUpEmailLink())"
        @add-passkey="addPasskey"
        @cancel-passkey="cancelPasskey"
        @send-verification="(kind) => send(verifyChallenge(), { data: { kind } })"
        @verify="(kind, code) => send(verifyCode(), { data: { kind, code }, preserveState: true })"
        @verify-with-passkey="verifyWithPasskey"
        @dismiss-problem="dismissProblem"
    />
</template>
