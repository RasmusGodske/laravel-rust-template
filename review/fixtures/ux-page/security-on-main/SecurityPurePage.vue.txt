<!--
Purpose: Sign-in and security
Who: a person signed in to this service, looking after how they get in.
Job: see and change how they sign in and prove it is them.
Reasons, in order:
  1. See the ways they can sign in.
  2. Set up or retire a second factor.
  3. See where they are signed in.
Not here: other people's security (an admin's page of a person) and the service's sign-in settings (Settings).
-->
<script setup lang="ts">
import { reactive, ref, computed } from 'vue';
import { Banner } from '@/stock-components/primitives/Banner';
import { Button } from '@/stock-components/primitives/Button';
import { TextInput } from '@/stock-components/primitives/TextInput';
import { FormField } from '@/stock-components/patterns/FormField';
import { ShieldCheck } from 'lucide-vue-next';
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

import { useTranslate } from '@/domain-components/modules/identity/modules/authentication/generated/translations';

const props = defineProps<
    IdentityAuthenticationSecurity & {
        componentEnvironment: ComponentEnvironment;
        /** Shown once set-up of an authenticator app has begun. */
        authenticatorSetup?: { otpauth_uri: string; secret: string; qr_svg: string } | null;
        /** Set once a code was sent to start setting up email codes. */
        emailCodeSent?: boolean;
        /** Why the last try did not work, or that it did. */
        problem?: 'verify_first' | 'did_not_work' | null;
    }
>();
const t = useTranslate(() => props.componentEnvironment);
const problemText = computed(() =>
    props.problem === 'verify_first'
        ? t('identity-authentication-security-verify-first')
        : props.problem === 'did_not_work'
          ? t('identity-authentication-security-did-not-work')
          : null,
);
const kindLabels = computed(() => factorKindLabelsOf(() => props.componentEnvironment));

const emit = defineEmits<{
    revokeSession: [id: string];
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
}>();

const methodLabels = computed<Record<string, string>>(() => ({
    password: t('identity-authentication-security-method-password'),
    magic_link: t('identity-authentication-security-method-magic-link'),
    passkey: t('identity-authentication-security-method-passkey'),
    oidc: t('identity-authentication-security-method-oidc'),
}));

const form = reactive({ name: '', days: '30' });
const codes = reactive<Record<string, string>>({});
const names = reactive<Record<string, string>>({});
const passkeyName = reactive({ value: '' });
const setupOpen = ref<FactorKind | null>(null);

function rowsOf(kind: FactorKind): FactorRow[] {
    return props.factors.filter((factor) => factor.kind === kind);
}

function openSetup(kind: FactorKind) {
    setupOpen.value = kind;
    if (kind === 'authenticator_code' || kind === 'email_code') emit('beginSetup', kind);
    if (kind === 'email_link') {
        emit('setUpEmailLink');
        setupOpen.value = null;
    }
}
</script>

<template>
    <IndexFrame
        :title="t('identity-authentication-security-sign-in-and-security')"
        :description="t('identity-authentication-security-how-you-sign-in-how')"
    >
        <template #icon><ShieldCheck class="size-5" /></template>
        <Banner v-if="problemText" intent="info">{{ problemText }}</Banner>

        <div class="flex flex-col gap-3">
            <h2 class="text-lg font-semibold text-foreground">
                {{ t('identity-authentication-security-ways-to-sign-in') }}
            </h2>
            <ul class="divide-y divide-border rounded-lg border border-border bg-card">
                <li v-for="method in sign_in_methods" :key="method" class="px-4 py-3 text-sm text-foreground">
                    {{ methodLabels[method] ?? method }}
                </li>
            </ul>
            <p class="text-sm text-muted-foreground">
                {{ t('identity-authentication-security-changing-a-password-and-connecting') }}
            </p>
        </div>

        <div class="flex flex-col gap-3">
            <h2 class="text-lg font-semibold text-foreground">
                {{ t('identity-authentication-security-two-step-verification') }}
            </h2>

            <div
                v-if="link_token"
                class="flex items-center justify-between gap-4 rounded-lg border border-border bg-card px-4 py-3"
            >
                <span class="text-sm text-foreground">{{
                    t('identity-authentication-security-you-opened-the-link-we')
                }}</span>
                <Button @click="emit('verify', 'email_link', link_token)">{{
                    t('identity-authentication-security-confirm-it-s-me')
                }}</Button>
            </div>

            <div
                v-if="change_factors_check.refusal && factors.length > 0"
                class="flex flex-col gap-3 rounded-lg border border-border bg-card p-4"
            >
                <h3 class="text-sm font-semibold text-foreground">
                    {{ t('identity-authentication-security-verify-it-s-you') }}
                </h3>
                <p class="text-sm text-muted-foreground">{{ change_factors_check.refusal.message }}</p>
                <div v-for="kind in factorKindOrder" :key="kind" class="flex flex-wrap items-end gap-2">
                    <template v-if="rowsOf(kind).length > 0">
                        <span class="w-40 text-sm text-foreground">{{ kindLabels[kind] }}</span>
                        <Button v-if="kind === 'passkey'" variant="outline" @click="emit('verifyWithPasskey')">{{
                            t('identity-authentication-security-use-passkey')
                        }}</Button>
                        <Button
                            v-else-if="kind === 'email_link'"
                            variant="outline"
                            @click="emit('sendVerification', kind)"
                            >{{ t('identity-authentication-security-email-me-a-link') }}</Button
                        >
                        <template v-else>
                            <Button
                                v-if="kind === 'email_code'"
                                variant="outline"
                                @click="emit('sendVerification', kind)"
                                >{{ t('identity-authentication-security-send-me-a-code') }}</Button
                            >
                            <form
                                class="flex items-end gap-2"
                                @submit.prevent="emit('verify', kind, codes['verify-' + kind] ?? '')"
                            >
                                <FormField
                                    :label="
                                        t('identity-authentication-security-code-of-kind', { kind: kindLabels[kind] })
                                    "
                                    required
                                >
                                    <TextInput v-model="codes['verify-' + kind]" />
                                </FormField>
                                <Button type="submit">{{ t('identity-authentication-security-verify') }}</Button>
                            </form>
                        </template>
                    </template>
                </div>
            </div>

            <div v-for="kind in factorKindOrder" :key="kind" class="flex flex-col gap-2">
                <h3 class="text-sm font-semibold text-foreground">{{ kindLabels[kind] }}</h3>
                <ul
                    v-if="rowsOf(kind).length > 0"
                    class="divide-y divide-border rounded-lg border border-border bg-card"
                >
                    <li
                        v-for="factor in rowsOf(kind)"
                        :key="factor.id"
                        class="flex flex-wrap items-center justify-between gap-4 px-4 py-3"
                    >
                        <span class="text-sm text-foreground">
                            {{
                                t('identity-authentication-security-factor-line', {
                                    name: factor.name,
                                    added: formatWhen(factor.added_at, componentEnvironment),
                                    lastUsed:
                                        (factor.last_used_at
                                            ? formatWhen(factor.last_used_at, componentEnvironment)
                                            : null) ?? t('identity-authentication-security-never'),
                                })
                            }}
                        </span>
                        <span class="flex items-end gap-2">
                            <form
                                v-if="kind === 'passkey'"
                                class="flex items-end gap-2"
                                @submit.prevent="emit('renameFactor', factor.id, names[factor.id] ?? factor.name)"
                            >
                                <FormField :label="t('identity-authentication-security-name')" required>
                                    <TextInput v-model="names[factor.id]" :placeholder="factor.name" />
                                </FormField>
                                <Button
                                    type="submit"
                                    variant="outline"
                                    size="sm"
                                    :disabled="change_factors_check.refusal !== null"
                                    :title="change_factors_check.refusal?.message"
                                    >{{ t('identity-authentication-security-rename') }}</Button
                                >
                            </form>
                            <Button
                                variant="outline"
                                size="sm"
                                :disabled="change_factors_check.refusal !== null"
                                :title="change_factors_check.refusal?.message"
                                @click="emit('retireFactor', factor.id)"
                                >{{ t('identity-authentication-security-remove') }}</Button
                            >
                        </span>
                    </li>
                </ul>
                <div v-if="kind === 'passkey' || rowsOf(kind).length === 0">
                    <Button
                        variant="outline"
                        size="sm"
                        :disabled="change_factors_check.refusal !== null"
                        :title="change_factors_check.refusal?.message"
                        @click="openSetup(kind)"
                        >{{
                            kind === 'passkey'
                                ? t('identity-authentication-security-add-passkey')
                                : t('identity-authentication-security-set-up')
                        }}</Button
                    >
                </div>

                <div
                    v-if="setupOpen === kind && kind === 'authenticator_code' && authenticatorSetup"
                    class="flex flex-col gap-3 rounded-lg border border-border bg-card p-4"
                >
                    <img
                        :src="svgDataUri(authenticatorSetup.qr_svg)"
                        :alt="t('identity-authentication-security-qr-code-to-scan-with')"
                        class="h-48 w-48 p-2"
                    />
                    <p class="text-sm text-muted-foreground">
                        {{ t('identity-authentication-security-or-type-this-secret-in') }}
                        <code class="text-foreground">{{ authenticatorSetup.secret }}</code>
                    </p>
                    <form class="flex items-end gap-2" @submit.prevent="emit('confirmSetup', kind, codes[kind] ?? '')">
                        <FormField :label="t('identity-authentication-security-code-from-the-app')" required>
                            <TextInput v-model="codes[kind]" />
                        </FormField>
                        <Button type="submit">{{ t('identity-authentication-security-finish') }}</Button>
                    </form>
                </div>
                <form
                    v-if="setupOpen === kind && kind === 'email_code' && emailCodeSent"
                    class="flex items-end gap-2 rounded-lg border border-border bg-card p-4"
                    @submit.prevent="emit('confirmSetup', kind, codes[kind] ?? '')"
                >
                    <FormField :label="t('identity-authentication-security-code-we-emailed-you')" required>
                        <TextInput v-model="codes[kind]" />
                    </FormField>
                    <Button type="submit">{{ t('identity-authentication-security-finish') }}</Button>
                </form>
                <form
                    v-if="setupOpen === kind && kind === 'passkey'"
                    class="flex items-end gap-2 rounded-lg border border-border bg-card p-4"
                    @submit.prevent="emit('addPasskey', passkeyName.value)"
                >
                    <FormField :label="t('identity-authentication-security-name-this-passkey')">
                        <TextInput v-model="passkeyName.value" />
                    </FormField>
                    <Button type="submit">{{ t('identity-authentication-security-create-passkey') }}</Button>
                </form>
            </div>
        </div>

        <div class="flex flex-col gap-3">
            <h2 class="text-lg font-semibold text-foreground">
                {{ t('identity-authentication-security-signed-in-on') }}
            </h2>
            <ul class="divide-y divide-border rounded-lg border border-border bg-card">
                <li
                    v-for="session in sessions"
                    :key="session.id"
                    class="flex items-center justify-between gap-4 px-4 py-3"
                >
                    <span class="text-sm text-foreground">
                        {{
                            t('identity-authentication-security-session-line', {
                                method: session.method,
                                lastSeen: formatWhen(session.last_seen_at, componentEnvironment),
                            })
                        }}
                        <span v-if="session.current" class="text-muted-foreground">{{
                            t('identity-authentication-security-this-device')
                        }}</span>
                    </span>
                    <Button
                        v-if="!session.current"
                        variant="outline"
                        size="sm"
                        @click="emit('revokeSession', session.id)"
                        >{{ t('identity-authentication-security-revoke') }}</Button
                    >
                </li>
            </ul>
        </div>
        <div class="flex flex-col gap-3">
            <h2 class="text-lg font-semibold text-foreground">
                {{ t('identity-authentication-security-recent-security-activity') }}
            </h2>
            <ul class="divide-y divide-border rounded-lg border border-border bg-card">
                <li v-for="(row, index) in factor_activity" :key="index" class="px-4 py-3 text-sm text-foreground">
                    {{
                        t(
                            row.by_someone_else
                                ? 'identity-authentication-security-activity-by-other'
                                : 'identity-authentication-security-activity',
                            {
                                at: formatWhen(row.at, componentEnvironment),
                                what: row.what,
                                kind: kindLabels[row.kind as FactorKind] ?? row.kind,
                            },
                        )
                    }}
                </li>
                <li v-if="factor_activity.length === 0" class="px-4 py-3 text-sm text-muted-foreground">
                    {{ t('identity-authentication-security-nothing-yet') }}
                </li>
            </ul>
        </div>

        <div class="flex flex-col gap-3">
            <h2 class="text-lg font-semibold text-foreground">
                {{ t('identity-authentication-security-connected-apps') }}
            </h2>
            <ul class="divide-y divide-border rounded-lg border border-border bg-card">
                <li v-for="app in mcp_apps" :key="app.id" class="flex items-center justify-between gap-4 px-4 py-3">
                    <span class="text-sm text-foreground">{{
                        t(
                            app.revoked
                                ? 'identity-authentication-security-app-line-revoked'
                                : 'identity-authentication-security-app-line',
                            { name: app.name, connected: formatWhen(app.connected_at, componentEnvironment) },
                        )
                    }}</span>
                    <Button v-if="!app.revoked" variant="outline" size="sm" @click="emit('revokeMcpApp', app.id)">{{
                        t('identity-authentication-security-disconnect')
                    }}</Button>
                </li>
            </ul>
        </div>
        <div class="flex flex-col gap-3">
            <h2 class="text-lg font-semibold text-foreground">
                {{ t('identity-authentication-security-api-tokens') }}
            </h2>
            <Banner v-if="new_secret" intent="success">
                {{ t('identity-authentication-security-copy-this-token-now-it') }} <code>{{ new_secret }}</code>
            </Banner>
            <ul class="divide-y divide-border rounded-lg border border-border bg-card">
                <li v-for="token in tokens" :key="token.id" class="flex items-center justify-between gap-4 px-4 py-3">
                    <span class="text-sm text-foreground">{{
                        t(
                            token.revoked
                                ? 'identity-authentication-security-token-line-revoked'
                                : 'identity-authentication-security-token-line',
                            { name: token.name, expires: formatWhen(token.expires_at, componentEnvironment) },
                        )
                    }}</span>
                    <Button v-if="!token.revoked" variant="outline" size="sm" @click="emit('revokeToken', token.id)">{{
                        t('identity-authentication-security-revoke')
                    }}</Button>
                </li>
            </ul>
            <form class="flex items-end gap-2" @submit.prevent="emit('createToken', form.name, Number(form.days))">
                <FormField :label="t('identity-authentication-security-token-name')" required>
                    <TextInput v-model="form.name" />
                </FormField>
                <FormField :label="t('identity-authentication-security-days-it-lasts')" required>
                    <TextInput v-model="form.days" />
                </FormField>
                <Button type="submit">{{ t('identity-authentication-security-make-a-token') }}</Button>
            </form>
        </div>
    </IndexFrame>
</template>
