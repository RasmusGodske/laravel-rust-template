<!--
Purpose: Sign-in and security
Who: a person signed in to this service, looking after how they get in.
Job: reach the part of their account security they want.
Reasons, in order:
  1. Reach the part they came for: how they sign in, where they are signed in, API tokens, connected apps (one compact card each, with a count).
Not here: the parts themselves (each has its page, the same component with a section), other people's security (an admin's page of a person) and the service's sign-in settings (Settings).
Sections of the same component, each a page of its own with one job:
  factors: see how they sign in (the ways, and the second steps) and set up, rename or remove a second step.
  sessions: see and control where they are signed in; the recent changes to how they sign in are part of that (the latest few are shown, and the page says so).
  tokens: create an API token (from a button, in a dialog) and revoke one.
  apps: see the apps they connected and disconnect one.
Modal: the secret of the token just made, shown once with a Copy button; create an API token (a name and how long it lasts); rename a passkey (a name); add a passkey (a name); set up an authenticator app (a code); set up email codes (a code): each a short form that opens from the button that names it.
States: refused (verify it is you first: said in the page and on the disabled buttons), failed (a banner), running (every button and dialog shows it and cannot be sent twice), a token just made (its secret is shown once in the page), an email link opened (confirm it is you).
Empty: every list says what it is for and the next step (second steps are rows that read Off; sessions and ways to sign in cannot be empty; activity, tokens and apps explain themselves).
UX decisions: one-time-secret-display.just-made, one-time-secret-display.already-shown, collection-display.can-grow, collection-display.stays-small, row-actions-display.one, row-actions-display.several, row-actions-display.one, form-placement.small, action-confirmation.only-itself, action-feedback.worked, action-feedback.failed, action-confirmation.can-be-undone, column-sorting.slow-or-unused, unavailable-display.blocked-now, empty-display.nothing-yet, empty-display.nothing-to-make, page-actions-placement.main, new-thing-wording.made-now
-->
<script setup lang="ts">
import { reactive, ref, computed, watch } from 'vue';
import { Banner } from '@/stock-components/primitives/Banner';
import { Button } from '@/stock-components/primitives/Button';
import { TextInput } from '@/stock-components/primitives/TextInput';
import { FormField } from '@/stock-components/patterns/FormField';
import { Braces, Fingerprint, Inbox, MonitorSmartphone, Pencil, Plug, ShieldCheck, Trash2 } from 'lucide-vue-next';
import { ActionMenu } from '@/stock-components/primitives/DropdownMenu';
import { Badge } from '@/stock-components/primitives/Badge';
import { Modal } from '@/stock-components/primitives/Modal';
import { CopyButton } from '@/stock-components/patterns/CopyButton';
import { ListRow, RowList } from '@/stock-components/patterns/ListRow';
import { ConfirmDialog } from '@/stock-components/patterns/ConfirmDialog';
import { DataTable, type DataTableColumn } from '@/stock-components/patterns/DataTable';
import { TablePanel, TablePanelFooter } from '@/stock-components/patterns/TablePanel';
import { usePagedRows } from '@/stock-components/lib/usePagedRows';
import { When } from '@/stock-components/patterns/When';
import { EmptyState } from '@/stock-components/patterns/EmptyState';
import { FormDialog } from '@/stock-components/patterns/FormDialog';
import { LinkCard } from '@/stock-components/patterns/LinkCard';
import { NumberInput } from '@/stock-components/primitives/NumberInput';
import { IndexFrame } from '@/stock-components/patterns/IndexFrame';
import { formatWhen } from '@/stock-components/lib/formatWhen';
import type { ComponentEnvironment } from '@/stock-components/lib/componentEnvironment';
import {
    factorKindLabels as factorKindLabelsOf,
    factorKindOrder,
    svgDataUri,
} from '@/domain-components/modules/identity/modules/authentication/modules/factor/factorLabels';
import type {
    FactorKind,
    FactorRow,
} from '@/domain-components/modules/identity/modules/authentication/modules/factor/generated/pages';
import type { IdentityAuthenticationSecurity } from '@/domain-components/modules/identity/modules/authentication/generated/pages';

import { PasskeyWaiting } from '@/domain-components/modules/identity/modules/authentication/components/PasskeyWaiting';
import { useTranslate } from '@/domain-components/modules/identity/modules/authentication/generated/translations';

const props = defineProps<
    IdentityAuthenticationSecurity & {
        componentEnvironment: ComponentEnvironment;
        /** Shown once set-up of an authenticator app has begun. */
        authenticatorSetup?: { otpauth_uri: string; secret: string; qr_svg: string } | null;
        /** Set once a code was sent to start setting up email codes. */
        emailCodeSent?: boolean;
        /** What the server said did not work (a wrong code), once: shown where the person did it. */
        serverProblem?: string | null;
        /** Why the last try did not work, or that it did. */
        clientProblem?: 'verify_first' | 'did_not_work' | null;
        /** Where each section's page is, by section: `factors`, `sessions`, `tokens`, `apps`. */
        paths?: Record<string, string>;
        /** A request of this page is on its way: the dialogs show it and cannot be sent twice. */
        processing?: boolean;
        /** A passkey request is waiting for the browser's window: it says so, with a Cancel. */
        passkeyWaiting?: boolean;
    }
>();
const t = useTranslate(() => props.componentEnvironment);
// The limits are the server's: they come with the page, and the page holds no copy of them.
const TOKEN_NAME_MAX = computed(() => props.limits.token_name_max_length);
const PASSKEY_NAME_MAX = computed(() => props.limits.passkey_name_max_length);
// A way to sign in has two things to do to it: a menu, also on a row that has one now (`row-actions-display.several`).
const factorActions = (factor: { id: string; name: string }) => {
    const disabled = props.change_factors_check.refusal !== null || (props.processing ?? false);
    return [
        {
            label: t('identity-authentication-security-rename'),
            icon: Pencil,
            disabled,
            onSelect: () => (renaming.value = { id: factor.id, name: factor.name }),
        },
        {
            label: t('identity-authentication-security-remove'),
            icon: Trash2,
            intent: 'destructive' as const,
            disabled,
            onSelect: () => (confirming.value = { kind: 'factor', id: factor.id, name: factor.name }),
        },
    ];
};
const problemText = computed(() =>
    props.serverProblem
        ? props.serverProblem
        : props.clientProblem === 'verify_first'
          ? t('identity-authentication-security-verify-first')
          : props.clientProblem === 'did_not_work'
            ? t('identity-authentication-security-did-not-work')
            : null,
);
const anyDialogOpen = computed(
    () =>
        tokenDialog.value ||
        renameDialog.value ||
        verifyDialog.value ||
        passkeyDialog.value ||
        authenticatorDialog.value ||
        emailCodeDialog.value ||
        emailLinkDialog.value,
);
const kindLabels = computed(() => factorKindLabelsOf(() => props.componentEnvironment));

const emit = defineEmits<{
    /** Something worked and the person is told, in words: the connected page shows it as a toast. */
    say: [message: string];
    revokeSession: [id: string];
    /** The person presses Connect on a way to sign in that can be connected to their account (a company login): where it goes, a POST. */
    connectAccount: [path: string];
    createToken: [name: string, expiresInDays: number];
    revokeToken: [id: string];
    revokeMcpApp: [id: string];
    renameFactor: [id: string, name: string];
    retireFactor: [id: string];
    beginSetup: [kind: FactorKind];
    confirmSetup: [kind: FactorKind, code: string];
    setUpEmailLink: [];
    addPasskey: [name: string];
    sendVerification: [kind: FactorKind];
    verify: [kind: FactorKind, code: string];
    verifyWithPasskey: [];
    cancelPasskey: [];
    dismissProblem: [];
}>();

const form = reactive({ name: '', days: 30 as number | null });
const tokenDialog = ref(false);
// The secret of a token just made is shown in a dialog of its own, once, until the person closes it.
const secretDialog = ref(false);
const touched = reactive<Record<string, boolean>>({});
const sixDigits = (value: string | undefined): boolean => /^\d{6}$/.test((value ?? '').replace(/\s+/g, ''));
const codeError = (key: string): string | undefined =>
    touched[key] && !sixDigits(codes[key]) ? t('identity-authentication-security-code-needs-six-digits') : undefined;
const verifyCodeError = computed(() => (verifying.value ? codeError('verify-' + verifying.value) : undefined));
const authenticatorCodeError = computed(() => codeError('authenticator_code'));
const emailCodeError = computed(() => codeError('email_code'));
const renameError = computed(() =>
    (renaming.value?.name ?? '').length > PASSKEY_NAME_MAX.value
        ? t('identity-authentication-security-name-too-long', { max: PASSKEY_NAME_MAX.value })
        : touched['rename'] && (renaming.value?.name ?? '').trim() === ''
          ? t('identity-authentication-security-passkey-name-needed')
          : undefined,
);
const passkeyNameError = computed(() =>
    passkeyName.value.length > PASSKEY_NAME_MAX.value
        ? t('identity-authentication-security-name-too-long', { max: PASSKEY_NAME_MAX.value })
        : undefined,
);
const resent = ref(false);
const resending = ref(false);
/** The last thing tried was sending the code again, and it failed: said beside that button, not at the code field. */
const resendFailed = ref(false);
function sendAgain(): void {
    resent.value = false;
    resendFailed.value = false;
    resending.value = true;
    emit('beginSetup', 'email_code');
}
// "We sent it again" is said when the server has answered and nothing went wrong, never before.
watch(
    () => props.processing,
    (busy) => {
        if (!busy && resending.value) {
            resent.value = problemText.value === null;
            // It worked: said as a toast, like every action that worked (`action-feedback.worked`), not as a line in the dialog.
            if (resent.value) emit('say', t('identity-authentication-security-sent-again', { email: props.email }));
            resendFailed.value = problemText.value !== null;
            resending.value = false;
        }
    },
);
function submitRename(): void {
    touched['rename'] = true;
    if (!renaming.value || (renaming.value.name ?? '').trim() === '' || renameError.value) return;
    const current = props.factors.find((factor) => factor.id === renaming.value?.id);
    // A name that is the one it already has changes nothing: the dialog closes, and no request is sent.
    if (current && current.name === renaming.value.name.trim()) {
        renaming.value = null;
        return;
    }
    emit('renameFactor', renaming.value.id, renaming.value.name.trim());
}
function submitVerify(): void {
    if (!verifying.value) return;
    const key = 'verify-' + verifying.value;
    touched[key] = true;
    if (!sixDigits(codes[key])) return;
    emit('verify', verifying.value, (codes[key] ?? '').replace(/\s+/g, ''));
}
function submitCode(kind: 'authenticator_code' | 'email_code'): void {
    touched[kind] = true;
    if (!sixDigits(codes[kind])) return;
    emit('confirmSetup', kind, (codes[kind] ?? '').replace(/\s+/g, ''));
}
const tried = ref(false);
// The messages of a try belong to that try: closing the dialog, by cancel, close or success, starts the next one clean.
watch(tokenDialog, (open) => {
    if (!open) {
        tried.value = false;
        nameTouched.value = false;
        daysTouched.value = false;
    }
});
const nameTouched = ref(false);
const daysTouched = ref(false);
const nameError = computed(() =>
    form.name.length > TOKEN_NAME_MAX.value
        ? t('identity-authentication-security-name-too-long', { max: TOKEN_NAME_MAX.value })
        : (tried.value || nameTouched.value) && form.name.trim() === ''
          ? t('identity-authentication-security-name-needed')
          : undefined,
);
const daysError = computed(() =>
    (tried.value || daysTouched.value) && form.days === null
        ? t('identity-authentication-security-days-needed')
        : undefined,
);
const createApiToken = (): void => {
    tried.value = true;
    if (form.name.trim() === '' || form.name.length > TOKEN_NAME_MAX.value || form.days === null) return;
    emit('createToken', form.name, form.days);
};
// The dialog closes when the token has been made (its secret is on the page); a refusal leaves it open with what was typed.
watch(
    () => props.new_secret,
    (secret) => {
        if (!secret) return;
        tokenDialog.value = false;
        form.name = '';
        secretDialog.value = true;
    },
    { immediate: true },
);
const sectionTitles = computed<Record<string, string>>(() => ({
    factors: t('identity-authentication-security-section-factors'),
    sessions: t('identity-authentication-security-section-sessions'),
    tokens: t('identity-authentication-security-section-tokens'),
    apps: t('identity-authentication-security-section-apps'),
}));
const sectionDescriptions = computed<Record<string, string>>(() => ({
    factors: t('identity-authentication-security-card-factors'),
    sessions: t('identity-authentication-security-card-sessions'),
    tokens: t('identity-authentication-security-card-tokens'),
    apps: t('identity-authentication-security-card-apps'),
}));
const cards = computed(() =>
    [
        { key: 'factors', icon: Fingerprint, count: props.factors.length },
        { key: 'sessions', icon: MonitorSmartphone, count: props.sessions.length },
        { key: 'tokens', icon: Braces, count: props.tokens.filter((token) => !token.revoked).length },
        { key: 'apps', icon: Plug, count: props.mcp_apps.filter((app) => !app.revoked).length },
    ].map((card) => ({
        ...card,
        title: sectionTitles.value[card.key] ?? '',
        description: sectionDescriptions.value[card.key] ?? '',
        href: props.paths?.[card.key] ?? '#',
    })),
);
const sectionTitle = computed(() =>
    props.section === ''
        ? t('identity-authentication-security-sign-in-and-security')
        : (sectionTitles.value[props.section] ?? ''),
);
const sectionDescription = computed(() =>
    props.section === ''
        ? t('identity-authentication-security-how-you-sign-in-how')
        : (sectionDescriptions.value[props.section] ?? ''),
);
const sectionIcon = computed(
    () =>
        ({ factors: Fingerprint, sessions: MonitorSmartphone, tokens: Braces, apps: Plug })[props.section] ??
        ShieldCheck,
);
const codes = reactive<Record<string, string>>({});
const passkeyName = reactive({ value: '' });
/** What a passkey made here can be used for on this service: said where it is made, since passkeys made as a second step before may not be found without an email. */
const passkeyDialogDescription = computed(
    () =>
        `${t('identity-authentication-security-passkey-dialog-description')} ${
            props.sign_in_methods.some((method) => method.key === 'passkey')
                ? t('identity-authentication-security-passkey-signs-in')
                : t('identity-authentication-security-passkey-second-step-only')
        }`,
);
const setupOpen = ref<FactorKind | null>(null);
const renaming = ref<{ id: string; name: string } | null>(null);
const verifying = ref<FactorKind | null>(null);
const verifyDialog = computed({
    get: () => verifying.value !== null,
    set: (open: boolean) => {
        if (!open) verifying.value = null;
    },
});

/** A dialog's open state is the state of the thing it belongs to; closing it clears that. */
const authenticatorDialog = computed({
    get: () => setupOpen.value === 'authenticator_code' && !!props.authenticatorSetup,
    set: (open: boolean) => {
        if (!open) setupOpen.value = null;
    },
});
const emailCodeDialog = computed({
    get: () => setupOpen.value === 'email_code' && !!props.emailCodeSent,
    set: (open: boolean) => {
        if (!open) setupOpen.value = null;
    },
});
const emailLinkDialog = computed({
    get: () => setupOpen.value === 'email_link',
    set: (open: boolean) => {
        if (!open) setupOpen.value = null;
    },
});
const passkeyDialog = computed({
    get: () => setupOpen.value === 'passkey',
    set: (open: boolean) => {
        if (!open) setupOpen.value = null;
    },
});
const renameDialog = computed({
    get: () => renaming.value !== null,
    set: (open: boolean) => {
        if (!open) renaming.value = null;
    },
});
watch(emailCodeDialog, (open) => {
    if (!open) {
        resent.value = false;
        resendFailed.value = false;
    }
});
// A verification that worked (nothing is refused any more) closes the verify dialog; a wrong code leaves it open with what was typed.
watch(
    () => props.change_factors_check.refusal === null,
    (verified) => {
        if (verified) verifying.value = null;
    },
);
// A rename that worked closes its dialog; and what a try said on a field is gone when its dialog is.
watch(
    () => props.factors.map((factor) => factor.name).join('|'),
    () => (renaming.value = null),
);
watch(anyDialogOpen, (open) => {
    emit('dismissProblem');
    if (!open) for (const key of Object.keys(touched)) delete touched[key];
});
// A second step that has just been made (or removed) closes the dialog that made it.
watch(
    () => props.factors.length,
    () => {
        setupOpen.value = null;
        renaming.value = null;
    },
);

function rowsOf(kind: FactorKind): FactorRow[] {
    return props.factors.filter((factor) => factor.kind === kind);
}

const kindsWithFactors = computed(() => factorKindOrder.filter((kind) => rowsOf(kind).length > 0));
const kindDescriptions = computed<Record<FactorKind, string>>(() => ({
    passkey: t('identity-authentication-security-kind-description-passkey'),
    authenticator_code: t('identity-authentication-security-kind-description-authenticator-code'),
    email_code: t('identity-authentication-security-kind-description-email-code'),
    email_link: t('identity-authentication-security-kind-description-email-link'),
}));

type TokenLine = IdentityAuthenticationSecurity['tokens'][number];
type SessionLine = IdentityAuthenticationSecurity['sessions'][number];
type AppLine = IdentityAuthenticationSecurity['mcp_apps'][number];

// Lists that can grow have pages (`collection-display.can-grow`).
const pagedSessions = usePagedRows(() => props.sessions, 10);
const pagedTokens = usePagedRows(() => props.tokens, 10);
const pagedApps = usePagedRows(() => props.mcp_apps, 10);
/** A narrow screen (a phone) gets rows that say every fact, not a table that is cut off (`collection-display.can-grow@phone`). */
const onPhone = computed(() => props.componentEnvironment.width < 640);

const tokenColumns = computed<DataTableColumn<TokenLine>[]>(() => [
    { key: 'name', label: t('identity-authentication-security-column-name') },
    { key: 'created_at', nowrap: true, label: t('identity-authentication-security-column-created') },
    { key: 'last_used_at', nowrap: true, label: t('identity-authentication-security-column-last-used') },
    { key: 'expires_at', nowrap: true, label: t('identity-authentication-security-column-expires') },
    { key: 'actions', label: '', sticky: 'right', nowrap: true },
]);
const sessionColumns = computed<DataTableColumn<SessionLine>[]>(() => [
    { key: 'device', label: t('identity-authentication-security-column-device') },
    { key: 'method', label: t('identity-authentication-security-column-method') },
    { key: 'ip_address', label: t('identity-authentication-security-column-where') },
    { key: 'last_seen_at', nowrap: true, label: t('identity-authentication-security-column-last-seen') },
    { key: 'actions', label: '', sticky: 'right', nowrap: true },
]);
const appColumns = computed<DataTableColumn<AppLine>[]>(() => [
    { key: 'name', label: t('identity-authentication-security-column-app') },
    { key: 'connected_at', nowrap: true, label: t('identity-authentication-security-column-connected') },
    { key: 'last_used_at', nowrap: true, label: t('identity-authentication-security-column-last-used') },
    { key: 'actions', label: '', sticky: 'right', nowrap: true },
]);

/** What is about to be revoked or disconnected: the dialog names it and asks once, because it cannot be undone and something may depend on it. */
const confirming = ref<{ kind: 'token' | 'app' | 'factor'; id: string; name: string } | null>(null);
const confirmDialog = computed({
    get: () => confirming.value !== null,
    set: (open: boolean) => {
        if (!open) confirming.value = null;
    },
});
const confirmTitle = computed(() => {
    const target = confirming.value;
    if (target?.kind === 'app')
        return t('identity-authentication-security-confirm-disconnect-app-title', { name: target.name });
    if (target?.kind === 'factor')
        return t('identity-authentication-security-confirm-remove-factor-title', { name: target.name });
    return t('identity-authentication-security-confirm-revoke-token-title', { name: target?.name ?? '' });
});
const confirmDescription = computed(() => {
    const kind = confirming.value?.kind;
    if (kind === 'app') return t('identity-authentication-security-confirm-disconnect-app-description');
    if (kind === 'factor') return t('identity-authentication-security-confirm-remove-factor-description');
    return t('identity-authentication-security-confirm-revoke-token-description');
});
const confirmLabel = computed(() => {
    const kind = confirming.value?.kind;
    if (kind === 'app') return t('identity-authentication-security-disconnect');
    if (kind === 'factor') return t('identity-authentication-security-remove');
    return t('identity-authentication-security-revoke');
});
/** The confirmation stays open, and busy, until the answer has come: a promise that settles when the request this page started is done. */
function carryOutConfirmed(): Promise<void> {
    const target = confirming.value;
    if (!target) return Promise.resolve();
    if (target.kind === 'token') emit('revokeToken', target.id);
    else if (target.kind === 'factor') emit('retireFactor', target.id);
    else emit('revokeMcpApp', target.id);
    return new Promise((resolve) => {
        let started = props.processing === true;
        const stop = watch(
            () => props.processing,
            (busy) => {
                if (busy) started = true;
                else if (started) {
                    stop();
                    resolve();
                }
            },
        );
        // Nothing started a request (no connected page): the dialog does not wait for ever.
        setTimeout(() => {
            if (!started) {
                stop();
                resolve();
            }
        }, 1500);
    });
}

function lastUsed(factor: FactorRow): string {
    return (
        (factor.last_used_at ? formatWhen(factor.last_used_at, props.componentEnvironment) : null) ??
        t('identity-authentication-security-never')
    );
}

function openSetup(kind: FactorKind) {
    setupOpen.value = kind;
    if (kind === 'authenticator_code' || kind === 'email_code') emit('beginSetup', kind);
}
</script>

<template>
    <IndexFrame :title="sectionTitle" :description="sectionDescription">
        <template #icon><component :is="sectionIcon" class="size-5" /></template>
        <template v-if="section === 'tokens' && tokens.length > 0" #actions>
            <Button @click="tokenDialog = true">{{ t('identity-authentication-security-new-token') }}</Button>
        </template>
        <Banner v-if="problemText && !anyDialogOpen" intent="destructive">{{ problemText }}</Banner>

        <div v-if="section === ''" class="@container">
            <div class="grid grid-cols-1 gap-3 @2xl:gap-6 @2xl:grid-cols-2 @5xl:grid-cols-3">
                <LinkCard
                    v-for="card in cards"
                    :key="card.key"
                    :compact="componentEnvironment.width < 640"
                    :href="card.href"
                    :icon="card.icon"
                    :title="card.title"
                    :description="card.description"
                    :count="card.count"
                />
            </div>
        </div>

        <template v-else-if="section === 'factors'">
            <div
                v-if="link_token"
                class="flex items-center justify-between gap-4 rounded-lg border border-border bg-card px-4 py-3"
            >
                <span class="text-sm text-foreground">{{
                    t('identity-authentication-security-you-opened-the-link-we')
                }}</span>
                <Button :disabled="processing" @click="emit('verify', 'email_link', link_token)">{{
                    t('identity-authentication-security-confirm-it-s-me')
                }}</Button>
            </div>

            <div
                v-if="change_factors_check.refusal && factors.length > 0"
                class="flex flex-col gap-3 rounded-lg border border-border bg-card p-4"
            >
                <h2 class="text-sm font-semibold text-foreground">
                    {{ t('identity-authentication-security-verify-it-s-you') }}
                </h2>
                <p class="text-sm text-muted-foreground">{{ change_factors_check.refusal.message }}</p>
                <div v-for="kind in kindsWithFactors" :key="kind" class="flex flex-wrap items-end gap-2">
                    <template v-if="kind">
                        <span class="w-40 text-sm text-foreground">{{ kindLabels[kind] }}</span>
                        <PasskeyWaiting
                            v-if="kind === 'passkey' && passkeyWaiting"
                            class="grow"
                            :component-environment="componentEnvironment"
                            @cancel="emit('cancelPasskey')"
                        />
                        <Button
                            v-else-if="kind === 'passkey'"
                            variant="outline"
                            :disabled="processing"
                            @click="emit('verifyWithPasskey')"
                            >{{ t('identity-authentication-security-use-passkey') }}</Button
                        >
                        <Button
                            v-else-if="kind === 'email_link'"
                            variant="outline"
                            :disabled="processing"
                            @click="emit('sendVerification', kind)"
                            >{{ t('identity-authentication-security-email-me-a-link') }}</Button
                        >
                        <template v-else>
                            <Button
                                v-if="kind === 'email_code'"
                                variant="outline"
                                :disabled="processing"
                                @click="emit('sendVerification', kind)"
                                >{{ t('identity-authentication-security-send-me-a-code') }}</Button
                            >
                            <Button variant="outline" :disabled="processing" @click="verifying = kind">{{
                                t('identity-authentication-security-enter-a-code')
                            }}</Button>
                        </template>
                    </template>
                </div>
            </div>

            <Banner v-if="change_factors_check.refusal" intent="info">{{
                change_factors_check.refusal.message
            }}</Banner>

            <section class="flex flex-col gap-3">
                <h2 class="text-base font-semibold text-foreground">
                    {{ t('identity-authentication-security-ways-to-sign-in') }}
                </h2>
                <RowList ux-decision="collection-display.stays-small">
                    <ListRow
                        v-for="method in sign_in_methods"
                        :key="method.key"
                        :title="method.label"
                        :description="method.description"
                    >
                        <template #status
                            ><Badge intent="success" dot>{{
                                t('identity-authentication-security-status-on')
                            }}</Badge></template
                        >
                        <template v-if="method.links.length > 0" #actions>
                            <div
                                v-for="link in method.links"
                                :key="link.key"
                                class="flex items-center gap-2"
                                data-testid="account-link"
                            >
                                <span class="text-sm text-foreground">{{ link.label }}</span>
                                <Badge v-if="link.linked" intent="success" data-testid="account-connected">{{
                                    t('identity-authentication-security-account-connected')
                                }}</Badge>
                                <Button
                                    v-else
                                    variant="outline"
                                    size="sm"
                                    :disabled="processing || change_factors_check.refusal !== null"
                                    :aria-label="
                                        t('identity-authentication-security-connect-account-label', {
                                            provider: link.label,
                                        })
                                    "
                                    :title="change_factors_check.refusal?.message"
                                    data-testid="connect-account"
                                    @click="emit('connectAccount', link.path)"
                                    >{{ t('identity-authentication-security-connect-account') }}</Button
                                >
                            </div>
                        </template>
                    </ListRow>
                </RowList>
            </section>

            <section class="flex flex-col gap-3">
                <div class="flex flex-col gap-1">
                    <h2 class="text-base font-semibold text-foreground">
                        {{ t('identity-authentication-security-two-step-verification') }}
                    </h2>
                    <p class="text-sm text-muted-foreground" data-testid="two-step-state">
                        {{
                            factors.length > 0
                                ? t('identity-authentication-security-two-step-is-on')
                                : t('identity-authentication-security-two-step-is-off')
                        }}
                    </p>
                </div>
                <RowList ux-decision="collection-display.stays-small">
                    <template v-for="kind in factorKindOrder" :key="kind">
                        <ListRow
                            :title="kindLabels[kind]"
                            :description="
                                kindDescriptions[kind] +
                                (kind !== 'passkey' && rowsOf(kind)[0]
                                    ? ' ' +
                                      t('identity-authentication-security-kind-last-used', {
                                          lastUsed: lastUsed(rowsOf(kind)[0]!),
                                      })
                                    : '')
                            "
                        >
                            <template #status>
                                <Badge :intent="rowsOf(kind).length > 0 ? 'success' : 'neutral'" dot>{{
                                    rowsOf(kind).length > 0
                                        ? t('identity-authentication-security-status-on')
                                        : t('identity-authentication-security-status-off')
                                }}</Badge>
                            </template>
                            <template #actions>
                                <Button
                                    v-if="kind === 'passkey' || rowsOf(kind).length === 0"
                                    variant="outline"
                                    size="sm"
                                    :disabled="change_factors_check.refusal !== null || processing"
                                    :title="change_factors_check.refusal?.message"
                                    @click="openSetup(kind)"
                                    >{{
                                        kind === 'passkey'
                                            ? t('identity-authentication-security-add-passkey')
                                            : t('identity-authentication-security-set-up')
                                    }}</Button
                                >
                                <Button
                                    v-else-if="rowsOf(kind)[0]"
                                    variant="outline"
                                    size="sm"
                                    :disabled="change_factors_check.refusal !== null || processing"
                                    :title="change_factors_check.refusal?.message"
                                    @click="
                                        confirming = { kind: 'factor', id: rowsOf(kind)[0]!.id, name: kindLabels[kind] }
                                    "
                                    >{{ t('identity-authentication-security-remove') }}</Button
                                >
                            </template>
                        </ListRow>
                        <ListRow
                            v-for="factor in kind === 'passkey' ? rowsOf(kind) : []"
                            :key="factor.id"
                            class="ps-8"
                            :title="factor.name"
                            :description="
                                t('identity-authentication-security-factor-line', {
                                    added: formatWhen(factor.added_at, componentEnvironment),
                                    lastUsed: lastUsed(factor),
                                })
                            "
                        >
                            <template #actions>
                                <ActionMenu
                                    ux-decision="row-actions-display.several"
                                    :component-environment="componentEnvironment"
                                    :label="t('identity-authentication-security-actions')"
                                    :items="factorActions(factor)"
                                />
                            </template>
                        </ListRow>
                    </template>
                </RowList>
            </section>
        </template>

        <template v-else-if="section === 'sessions'">
            <TablePanel ux-decision="collection-display.can-grow">
                <ul v-if="onPhone" class="divide-y divide-border" data-testid="session-rows">
                    <li
                        v-for="row in pagedSessions.pageRows.value"
                        :key="row.id"
                        class="flex items-start justify-between gap-3 px-4 py-3"
                    >
                        <div class="min-w-0">
                            <p class="flex flex-wrap items-center gap-2 text-sm font-medium text-foreground">
                                {{ row.device || t('identity-authentication-security-unknown-device') }}
                                <Badge v-if="row.current" intent="info">{{
                                    t('identity-authentication-security-this-device')
                                }}</Badge>
                            </p>
                            <dl class="mt-1 grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-0.5 text-sm">
                                <dt class="text-muted-foreground">
                                    {{ t('identity-authentication-security-column-method') }}
                                </dt>
                                <dd class="text-foreground">{{ row.method_label }}</dd>
                                <dt class="text-muted-foreground">
                                    {{ t('identity-authentication-security-column-where') }}
                                </dt>
                                <dd class="text-foreground">
                                    {{ row.ip_address || t('identity-authentication-security-not-known') }}
                                </dd>
                                <dt class="text-muted-foreground">
                                    {{ t('identity-authentication-security-column-last-seen') }}
                                </dt>
                                <dd class="text-foreground">
                                    <When :value="row.last_seen_at" :component-environment="componentEnvironment" />
                                </dd>
                            </dl>
                        </div>
                        <Button
                            v-if="!row.current"
                            variant="outline"
                            size="sm"
                            :disabled="processing"
                            @click="emit('revokeSession', row.id)"
                            >{{ t('identity-authentication-security-sign-out') }}</Button
                        >
                    </li>
                </ul>
                <DataTable v-else :rows="pagedSessions.pageRows.value" :columns="sessionColumns" row-key="id">
                    <template #cell-device="{ row }">
                        <span class="flex flex-wrap items-center gap-2">
                            <span class="font-medium text-foreground">{{
                                row.device || t('identity-authentication-security-unknown-device')
                            }}</span>
                            <Badge v-if="row.current" intent="info">{{
                                t('identity-authentication-security-this-device')
                            }}</Badge>
                        </span>
                    </template>
                    <template #cell-method="{ row }">{{ row.method_label }}</template>
                    <template #cell-ip_address="{ row }">{{
                        row.ip_address || t('identity-authentication-security-not-known')
                    }}</template>
                    <template #cell-last_seen_at="{ row }"
                        ><When :value="row.last_seen_at" :component-environment="componentEnvironment"
                    /></template>
                    <template #cell-actions="{ row }">
                        <div class="flex justify-end">
                            <Button
                                v-if="!row.current"
                                variant="outline"
                                size="sm"
                                :disabled="processing"
                                @click="emit('revokeSession', row.id)"
                                >{{ t('identity-authentication-security-sign-out') }}</Button
                            >
                        </div>
                    </template>
                </DataTable>
                <template #footer>
                    <TablePanelFooter
                        :total="pagedSessions.paged.value ? pagedSessions.total.value : undefined"
                        :page="pagedSessions.page.value"
                        :per-page="pagedSessions.perPage"
                        :count="pagedSessions.total.value"
                        :count-label="
                            t('identity-authentication-security-count-sessions', { count: pagedSessions.total.value })
                        "
                        @page="pagedSessions.setPage"
                    />
                </template>
            </TablePanel>

            <section class="flex flex-col gap-3">
                <h2 class="text-base font-semibold text-foreground">
                    {{ t('identity-authentication-security-recent-security-activity') }}
                </h2>
                <p
                    v-if="factor_activity.length === 0"
                    class="rounded-lg border border-border bg-card px-4 py-3 text-sm text-muted-foreground"
                >
                    {{ t('identity-authentication-security-activity-empty') }}
                </p>
                <RowList v-else ux-decision="collection-display.stays-small">
                    <ListRow
                        v-for="(row, index) in factor_activity"
                        :key="index"
                        :title="
                            t('identity-authentication-security-activity-title', {
                                kind: kindLabels[row.kind as FactorKind] ?? row.kind,
                                what: row.what,
                            })
                        "
                        :description="
                            t(
                                row.by_someone_else
                                    ? 'identity-authentication-security-activity-by-other'
                                    : 'identity-authentication-security-activity',
                                {
                                    at: formatWhen(row.at, componentEnvironment),
                                    kind: kindLabels[row.kind as FactorKind] ?? row.kind,
                                },
                            )
                        "
                    />
                </RowList>
                <p class="text-sm text-muted-foreground">
                    {{ t('identity-authentication-security-activity-latest-note') }}
                </p>
            </section>
        </template>

        <template v-else-if="section === 'apps'">
            <TablePanel v-if="mcp_apps.length === 0" ux-decision="collection-display.can-grow">
                <EmptyState
                    ux-decision="empty-display.nothing-to-make"
                    :icon="Inbox"
                    :title="t('identity-authentication-security-apps-empty-title')"
                    :description="t('identity-authentication-security-apps-empty-description')"
                />
            </TablePanel>
            <template v-else
                ><TablePanel ux-decision="collection-display.can-grow">
                    <ul v-if="onPhone" class="divide-y divide-border" data-testid="app-rows">
                        <li
                            v-for="row in pagedApps.pageRows.value"
                            :key="row.id"
                            class="flex items-start justify-between gap-3 px-4 py-3"
                        >
                            <div class="min-w-0">
                                <p class="flex flex-wrap items-center gap-2 text-sm font-medium text-foreground">
                                    {{ row.name }}
                                    <Badge v-if="row.revoked">{{
                                        t('identity-authentication-security-status-revoked')
                                    }}</Badge>
                                </p>
                                <dl class="mt-1 grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-0.5 text-sm">
                                    <dt class="text-muted-foreground">
                                        {{ t('identity-authentication-security-column-connected') }}
                                    </dt>
                                    <dd class="text-foreground">
                                        <When :value="row.connected_at" :component-environment="componentEnvironment" />
                                    </dd>
                                    <dt class="text-muted-foreground">
                                        {{ t('identity-authentication-security-column-last-used') }}
                                    </dt>
                                    <dd class="text-foreground">
                                        <When
                                            v-if="row.last_used_at"
                                            :value="row.last_used_at"
                                            :component-environment="componentEnvironment"
                                        /><span v-else class="text-muted-foreground">{{
                                            t('identity-authentication-security-never-used')
                                        }}</span>
                                    </dd>
                                </dl>
                            </div>
                            <Button
                                v-if="!row.revoked"
                                variant="outline"
                                size="sm"
                                :disabled="processing"
                                @click="confirming = { kind: 'app', id: row.id, name: row.name }"
                                >{{ t('identity-authentication-security-disconnect') }}</Button
                            >
                        </li>
                    </ul>
                    <DataTable v-else :rows="pagedApps.pageRows.value" :columns="appColumns" row-key="id">
                        <template #cell-name="{ row }">
                            <span class="flex flex-wrap items-center gap-2">
                                <span class="font-medium text-foreground">{{ row.name }}</span>
                                <Badge v-if="row.revoked">{{
                                    t('identity-authentication-security-status-revoked')
                                }}</Badge>
                            </span>
                        </template>
                        <template #cell-connected_at="{ row }"
                            ><When :value="row.connected_at" :component-environment="componentEnvironment"
                        /></template>
                        <template #cell-last_used_at="{ row }">
                            <When
                                v-if="row.last_used_at"
                                :value="row.last_used_at"
                                :component-environment="componentEnvironment"
                            />
                            <span v-else class="text-muted-foreground">{{
                                t('identity-authentication-security-never-used')
                            }}</span>
                        </template>
                        <template #cell-actions="{ row }">
                            <div class="flex justify-end">
                                <Button
                                    v-if="!row.revoked"
                                    variant="outline"
                                    size="sm"
                                    :disabled="processing"
                                    @click="confirming = { kind: 'app', id: row.id, name: row.name }"
                                    >{{ t('identity-authentication-security-disconnect') }}</Button
                                >
                            </div>
                        </template>
                    </DataTable>
                    <template #footer>
                        <TablePanelFooter
                            :total="pagedApps.paged.value ? pagedApps.total.value : undefined"
                            :page="pagedApps.page.value"
                            :per-page="pagedApps.perPage"
                            :count="pagedApps.total.value"
                            :count-label="
                                t('identity-authentication-security-count-apps', { count: pagedApps.total.value })
                            "
                            @page="pagedApps.setPage"
                        />
                    </template> </TablePanel
            ></template>
        </template>

        <template v-else-if="section === 'tokens'">
            <TablePanel v-if="tokens.length === 0" ux-decision="collection-display.can-grow">
                <EmptyState
                    ux-decision="empty-display.nothing-yet"
                    :icon="Inbox"
                    :title="t('identity-authentication-security-tokens-empty-title')"
                    :description="t('identity-authentication-security-tokens-empty-description')"
                >
                    <Button @click="tokenDialog = true">{{ t('identity-authentication-security-new-token') }}</Button>
                </EmptyState>
            </TablePanel>
            <template v-else
                ><TablePanel ux-decision="collection-display.can-grow">
                    <ul v-if="onPhone" class="divide-y divide-border" data-testid="token-rows">
                        <li
                            v-for="row in pagedTokens.pageRows.value"
                            :key="row.id"
                            class="flex items-start justify-between gap-3 px-4 py-3"
                        >
                            <div class="min-w-0">
                                <p class="flex flex-wrap items-center gap-2 text-sm font-medium text-foreground">
                                    {{ row.name }}
                                    <Badge v-if="row.revoked">{{
                                        t('identity-authentication-security-status-revoked')
                                    }}</Badge>
                                </p>
                                <dl class="mt-1 grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-0.5 text-sm">
                                    <dt class="text-muted-foreground">
                                        {{ t('identity-authentication-security-column-created') }}
                                    </dt>
                                    <dd class="text-foreground">
                                        <When :value="row.created_at" :component-environment="componentEnvironment" />
                                    </dd>
                                    <dt class="text-muted-foreground">
                                        {{ t('identity-authentication-security-column-last-used') }}
                                    </dt>
                                    <dd class="text-foreground">
                                        <When
                                            v-if="row.last_used_at"
                                            :value="row.last_used_at"
                                            :component-environment="componentEnvironment"
                                        /><span v-else class="text-muted-foreground">{{
                                            t('identity-authentication-security-never-used')
                                        }}</span>
                                    </dd>
                                    <dt class="text-muted-foreground">
                                        {{ t('identity-authentication-security-column-expires') }}
                                    </dt>
                                    <dd class="text-foreground">
                                        <When :value="row.expires_at" :component-environment="componentEnvironment" />
                                    </dd>
                                </dl>
                            </div>
                            <Button
                                v-if="!row.revoked"
                                variant="outline"
                                size="sm"
                                :disabled="processing"
                                @click="confirming = { kind: 'token', id: row.id, name: row.name }"
                                >{{ t('identity-authentication-security-revoke') }}</Button
                            >
                        </li>
                    </ul>
                    <DataTable v-else :rows="pagedTokens.pageRows.value" :columns="tokenColumns" row-key="id">
                        <template #cell-name="{ row }">
                            <span class="flex flex-wrap items-center gap-2">
                                <span class="font-medium text-foreground">{{ row.name }}</span>
                                <Badge v-if="row.revoked">{{
                                    t('identity-authentication-security-status-revoked')
                                }}</Badge>
                            </span>
                        </template>
                        <template #cell-created_at="{ row }"
                            ><When :value="row.created_at" :component-environment="componentEnvironment"
                        /></template>
                        <template #cell-last_used_at="{ row }">
                            <When
                                v-if="row.last_used_at"
                                :value="row.last_used_at"
                                :component-environment="componentEnvironment"
                            />
                            <span v-else class="text-muted-foreground">{{
                                t('identity-authentication-security-never-used')
                            }}</span>
                        </template>
                        <template #cell-expires_at="{ row }"
                            ><When :value="row.expires_at" :component-environment="componentEnvironment"
                        /></template>
                        <template #cell-actions="{ row }">
                            <div class="flex justify-end">
                                <Button
                                    v-if="!row.revoked"
                                    variant="outline"
                                    size="sm"
                                    :disabled="processing"
                                    @click="confirming = { kind: 'token', id: row.id, name: row.name }"
                                    >{{ t('identity-authentication-security-revoke') }}</Button
                                >
                            </div>
                        </template>
                    </DataTable>
                    <template #footer>
                        <TablePanelFooter
                            :total="pagedTokens.paged.value ? pagedTokens.total.value : undefined"
                            :page="pagedTokens.page.value"
                            :per-page="pagedTokens.perPage"
                            :count="pagedTokens.total.value"
                            :count-label="
                                t('identity-authentication-security-count-tokens', { count: pagedTokens.total.value })
                            "
                            @page="pagedTokens.setPage"
                        />
                    </template> </TablePanel
            ></template>
        </template>

        <Modal
            v-model="secretDialog"
            :component-environment="componentEnvironment"
            :title="t('identity-authentication-security-token-created-title')"
            :description="t('identity-authentication-security-copy-this-token-now-it')"
        >
            <div class="flex flex-col gap-3">
                <code class="break-all rounded-md border border-border bg-muted px-3 py-2 text-sm text-foreground">{{
                    new_secret
                }}</code>
                <div class="flex flex-wrap items-center justify-between gap-2">
                    <CopyButton
                        :component-environment="componentEnvironment"
                        :value="new_secret ?? ''"
                        :copied-label="t('identity-authentication-security-copied')"
                        >{{ t('identity-authentication-security-copy') }}</CopyButton
                    >
                    <Button @click="secretDialog = false">{{ t('identity-authentication-security-done') }}</Button>
                </div>
            </div>
        </Modal>

        <ConfirmDialog
            v-model:open="confirmDialog"
            ux-decision="action-confirmation.only-itself"
            destructive
            :component-environment="componentEnvironment"
            :loading="processing ?? false"
            :title="confirmTitle"
            :description="confirmDescription"
            :confirm-label="confirmLabel"
            :cancel-label="t('identity-authentication-security-cancel')"
            @confirm="carryOutConfirmed"
        />

        <FormDialog
            v-model:open="tokenDialog"
            ux-decision="form-placement.small"
            :component-environment="componentEnvironment"
            :title="t('identity-authentication-security-new-token')"
            :description="t('identity-authentication-security-token-dialog-description')"
            :submit-label="t('identity-authentication-security-new-token')"
            :cancel-label="t('identity-authentication-security-cancel')"
            :processing="processing ?? false"
            @submit="createApiToken"
        >
            <FormField
                :label="t('identity-authentication-security-token-name')"
                :hint="t('identity-authentication-security-token-name-hint')"
                :error="nameError || problemText || undefined"
                required
            >
                <TextInput v-model="form.name" @blur="nameTouched = true" />
            </FormField>
            <FormField
                :label="t('identity-authentication-security-days-it-lasts')"
                :hint="t('identity-authentication-security-days-hint', { max: limits.token_days_max })"
                :error="daysError"
                required
            >
                <NumberInput
                    v-model="form.days"
                    :min="1"
                    :max="limits.token_days_max"
                    :step="1"
                    @blur="daysTouched = true"
                />
            </FormField>
        </FormDialog>

        <FormDialog
            v-model:open="renameDialog"
            ux-decision="form-placement.small"
            :component-environment="componentEnvironment"
            :processing="processing ?? false"
            :title="t('identity-authentication-security-rename-passkey')"
            :submit-label="t('identity-authentication-security-rename')"
            :cancel-label="t('identity-authentication-security-cancel')"
            @submit="submitRename"
        >
            <FormField
                :label="t('identity-authentication-security-name')"
                :hint="t('identity-authentication-security-passkey-name-hint')"
                :error="renameError || problemText || undefined"
                required
            >
                <TextInput v-if="renaming" v-model="renaming.name" @blur="touched['rename'] = true" />
            </FormField>
        </FormDialog>

        <FormDialog
            v-model:open="verifyDialog"
            ux-decision="form-placement.small"
            :component-environment="componentEnvironment"
            :processing="processing ?? false"
            :title="t('identity-authentication-security-verify-it-s-you')"
            :description="change_factors_check.refusal?.message"
            :submit-label="t('identity-authentication-security-verify')"
            :cancel-label="t('identity-authentication-security-cancel')"
            @submit="submitVerify"
        >
            <FormField
                :label="
                    t('identity-authentication-security-code-of-kind', { kind: verifying ? kindLabels[verifying] : '' })
                "
                :hint="t('identity-authentication-security-code-hint')"
                :error="verifyCodeError || problemText || undefined"
                required
            >
                <TextInput
                    v-if="verifying"
                    v-model="codes['verify-' + verifying]"
                    autocomplete="one-time-code"
                    @blur="touched['verify-' + verifying] = true"
                />
            </FormField>
        </FormDialog>

        <FormDialog
            v-model:open="passkeyDialog"
            ux-decision="form-placement.small"
            :component-environment="componentEnvironment"
            :processing="processing ?? false"
            :title="t('identity-authentication-security-add-passkey')"
            :description="passkeyDialogDescription"
            :submit-label="t('identity-authentication-security-add-passkey')"
            :cancel-label="t('identity-authentication-security-cancel')"
            @submit="!passkeyNameError && emit('addPasskey', passkeyName.value)"
        >
            <PasskeyWaiting
                v-if="passkeyWaiting"
                :component-environment="componentEnvironment"
                @cancel="emit('cancelPasskey')"
            />
            <FormField
                :label="t('identity-authentication-security-name-this-passkey')"
                :hint="t('identity-authentication-security-passkey-name-hint')"
                :error="passkeyNameError || problemText || undefined"
            >
                <TextInput v-model="passkeyName.value" />
            </FormField>
        </FormDialog>

        <FormDialog
            v-model:open="authenticatorDialog"
            ux-decision="form-placement.small"
            :component-environment="componentEnvironment"
            :processing="processing ?? false"
            :title="t('identity-authentication-security-setup-authenticator-title')"
            :description="t('identity-authentication-security-setup-authenticator-description')"
            :submit-label="t('identity-authentication-security-turn-on')"
            :cancel-label="t('identity-authentication-security-cancel')"
            @submit="submitCode('authenticator_code')"
        >
            <template v-if="authenticatorSetup">
                <img
                    :src="svgDataUri(authenticatorSetup.qr_svg)"
                    :alt="t('identity-authentication-security-qr-code-to-scan-with')"
                    class="mx-auto h-48 w-48 p-2"
                />
                <p class="text-sm text-muted-foreground">
                    {{ t('identity-authentication-security-or-type-this-secret-in') }}
                    <code class="break-all text-foreground">{{ authenticatorSetup.secret }}</code>
                </p>
            </template>
            <FormField
                :label="t('identity-authentication-security-code-from-the-app')"
                :hint="t('identity-authentication-security-code-hint')"
                :error="authenticatorCodeError || problemText || undefined"
                required
            >
                <TextInput
                    v-model="codes['authenticator_code']"
                    autocomplete="one-time-code"
                    @blur="touched['authenticator_code'] = true"
                />
            </FormField>
        </FormDialog>

        <FormDialog
            v-model:open="emailCodeDialog"
            ux-decision="form-placement.small"
            :component-environment="componentEnvironment"
            :processing="processing ?? false"
            :title="t('identity-authentication-security-setup-email-code-title')"
            :description="t('identity-authentication-security-setup-email-code-sent', { email })"
            :submit-label="t('identity-authentication-security-turn-on')"
            :cancel-label="t('identity-authentication-security-cancel')"
            @submit="submitCode('email_code')"
        >
            <FormField
                :label="t('identity-authentication-security-code-we-emailed-you')"
                :hint="t('identity-authentication-security-code-hint')"
                :error="emailCodeError || (resendFailed ? undefined : problemText) || undefined"
                required
            >
                <TextInput
                    v-model="codes['email_code']"
                    autocomplete="one-time-code"
                    @blur="touched['email_code'] = true"
                />
            </FormField>
            <div>
                <Button type="button" variant="ghost" size="sm" :disabled="processing" @click="sendAgain">{{
                    t('identity-authentication-security-send-again')
                }}</Button>
                <p v-if="resendFailed && problemText" class="mt-1 text-sm text-destructive" role="alert">
                    {{ problemText }}
                </p>
            </div>
        </FormDialog>

        <FormDialog
            v-model:open="emailLinkDialog"
            ux-decision="form-placement.small"
            :component-environment="componentEnvironment"
            :processing="processing ?? false"
            :title="t('identity-authentication-security-setup-email-link-title')"
            :description="t('identity-authentication-security-setup-email-link-description', { email })"
            :submit-label="t('identity-authentication-security-turn-on')"
            :cancel-label="t('identity-authentication-security-cancel')"
            @submit="emit('setUpEmailLink')"
        >
            <Banner v-if="problemText" intent="destructive">{{ problemText }}</Banner>
        </FormDialog>
    </IndexFrame>
</template>
