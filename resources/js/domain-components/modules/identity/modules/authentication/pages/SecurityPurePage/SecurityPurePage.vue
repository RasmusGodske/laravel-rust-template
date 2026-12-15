<script setup lang="ts">
import { reactive, ref } from 'vue';
import { Banner } from '@/stock-components/primitives/Banner';
import { Button } from '@/stock-components/primitives/Button';
import { TextInput } from '@/stock-components/primitives/TextInput';
import { FormField } from '@/stock-components/patterns/FormField';
import { PageHeader } from '@/stock-components/patterns/PageHeader';
import type { ComponentEnvironment } from '@/stock-components/lib/componentEnvironment';
import {
    factorKindLabels,
    factorKindOrder,
    svgDataUri,
} from '@/domain-components/modules/identity/modules/authentication/modules/factor/factorLabels';
import type {
    FactorKind,
    FactorRow,
} from '@/domain-components/modules/identity/modules/authentication/modules/factor/generated/pages';
import type { IdentityAuthenticationSecurity } from '@/domain-components/modules/identity/modules/authentication/generated/pages';

const props = defineProps<
    IdentityAuthenticationSecurity & {
        componentEnvironment: ComponentEnvironment;
        /** Shown once set-up of an authenticator app has begun. */
        authenticatorSetup?: { otpauth_uri: string; secret: string; qr_svg: string } | null;
        /** Set once a code was sent to start setting up email codes. */
        emailCodeSent?: boolean;
        /** Why the last try did not work, or that it did. */
        message?: string | null;
    }
>();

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

const methodLabels: Record<string, string> = {
    password: 'Password',
    magic_link: 'Email link',
    passkey: 'Passkey',
    oidc: 'Single sign-on',
};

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
    <section class="flex flex-col gap-8">
        <PageHeader
            title="Sign-in and security"
            description="How you sign in, how you prove it is you, and where you are signed in."
        />
        <Banner v-if="message" intent="info">{{ message }}</Banner>

        <div class="flex flex-col gap-3">
            <h2 class="text-lg font-semibold text-foreground">Ways to sign in</h2>
            <ul class="divide-y divide-border rounded-lg border border-border bg-card">
                <li v-for="method in sign_in_methods" :key="method" class="px-4 py-3 text-sm text-foreground">
                    {{ methodLabels[method] ?? method }}
                </li>
            </ul>
            <p class="text-sm text-muted-foreground">
                Changing a password and connecting other accounts are not part of this page yet.
            </p>
        </div>

        <div class="flex flex-col gap-3">
            <h2 class="text-lg font-semibold text-foreground">Two-step verification</h2>

            <div
                v-if="link_token"
                class="flex items-center justify-between gap-4 rounded-lg border border-border bg-card px-4 py-3"
            >
                <span class="text-sm text-foreground">You opened the link we emailed you.</span>
                <Button @click="emit('verify', 'email_link', link_token)">Confirm it's me</Button>
            </div>

            <div
                v-if="change_factors_check.refusal && factors.length > 0"
                class="flex flex-col gap-3 rounded-lg border border-border bg-card p-4"
            >
                <h3 class="text-sm font-semibold text-foreground">Verify it's you</h3>
                <p class="text-sm text-muted-foreground">{{ change_factors_check.refusal.message }}</p>
                <div v-for="kind in factorKindOrder" :key="kind" class="flex flex-wrap items-end gap-2">
                    <template v-if="rowsOf(kind).length > 0">
                        <span class="w-40 text-sm text-foreground">{{ factorKindLabels[kind] }}</span>
                        <Button v-if="kind === 'passkey'" variant="outline" @click="emit('verifyWithPasskey')"
                            >Use passkey</Button
                        >
                        <Button
                            v-else-if="kind === 'email_link'"
                            variant="outline"
                            @click="emit('sendVerification', kind)"
                            >Email me a link</Button
                        >
                        <template v-else>
                            <Button
                                v-if="kind === 'email_code'"
                                variant="outline"
                                @click="emit('sendVerification', kind)"
                                >Send me a code</Button
                            >
                            <form
                                class="flex items-end gap-2"
                                @submit.prevent="emit('verify', kind, codes['verify-' + kind] ?? '')"
                            >
                                <FormField :label="'Code (' + factorKindLabels[kind] + ')'" required>
                                    <TextInput v-model="codes['verify-' + kind]" />
                                </FormField>
                                <Button type="submit">Verify</Button>
                            </form>
                        </template>
                    </template>
                </div>
            </div>

            <div v-for="kind in factorKindOrder" :key="kind" class="flex flex-col gap-2">
                <h3 class="text-sm font-semibold text-foreground">{{ factorKindLabels[kind] }}</h3>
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
                            {{ factor.name }}, added {{ factor.added_at }}, last used
                            {{ factor.last_used_at ?? 'never' }}
                        </span>
                        <span class="flex items-end gap-2">
                            <form
                                v-if="kind === 'passkey'"
                                class="flex items-end gap-2"
                                @submit.prevent="emit('renameFactor', factor.id, names[factor.id] ?? factor.name)"
                            >
                                <FormField label="Name" required>
                                    <TextInput v-model="names[factor.id]" :placeholder="factor.name" />
                                </FormField>
                                <Button
                                    type="submit"
                                    variant="outline"
                                    size="sm"
                                    :disabled="change_factors_check.refusal !== null"
                                    :title="change_factors_check.refusal?.message"
                                    >Rename</Button
                                >
                            </form>
                            <Button
                                variant="outline"
                                size="sm"
                                :disabled="change_factors_check.refusal !== null"
                                :title="change_factors_check.refusal?.message"
                                @click="emit('retireFactor', factor.id)"
                                >Remove</Button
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
                        >{{ kind === 'passkey' ? 'Add passkey' : 'Set up' }}</Button
                    >
                </div>

                <div
                    v-if="setupOpen === kind && kind === 'authenticator_code' && authenticatorSetup"
                    class="flex flex-col gap-3 rounded-lg border border-border bg-card p-4"
                >
                    <img
                        :src="svgDataUri(authenticatorSetup.qr_svg)"
                        alt="QR code to scan with your authenticator app"
                        class="h-48 w-48 p-2"
                    />
                    <p class="text-sm text-muted-foreground">
                        Or type this secret in: <code class="text-foreground">{{ authenticatorSetup.secret }}</code>
                    </p>
                    <form class="flex items-end gap-2" @submit.prevent="emit('confirmSetup', kind, codes[kind] ?? '')">
                        <FormField label="Code from the app" required>
                            <TextInput v-model="codes[kind]" />
                        </FormField>
                        <Button type="submit">Finish</Button>
                    </form>
                </div>
                <form
                    v-if="setupOpen === kind && kind === 'email_code' && emailCodeSent"
                    class="flex items-end gap-2 rounded-lg border border-border bg-card p-4"
                    @submit.prevent="emit('confirmSetup', kind, codes[kind] ?? '')"
                >
                    <FormField label="Code we emailed you" required>
                        <TextInput v-model="codes[kind]" />
                    </FormField>
                    <Button type="submit">Finish</Button>
                </form>
                <form
                    v-if="setupOpen === kind && kind === 'passkey'"
                    class="flex items-end gap-2 rounded-lg border border-border bg-card p-4"
                    @submit.prevent="emit('addPasskey', passkeyName.value)"
                >
                    <FormField label="Name this passkey">
                        <TextInput v-model="passkeyName.value" />
                    </FormField>
                    <Button type="submit">Create passkey</Button>
                </form>
            </div>
        </div>

        <div class="flex flex-col gap-3">
            <h2 class="text-lg font-semibold text-foreground">Signed in on</h2>
            <ul class="divide-y divide-border rounded-lg border border-border bg-card">
                <li
                    v-for="session in sessions"
                    :key="session.id"
                    class="flex items-center justify-between gap-4 px-4 py-3"
                >
                    <span class="text-sm text-foreground">
                        {{ session.method }}, last seen {{ session.last_seen_at }}
                        <span v-if="session.current" class="text-muted-foreground">(this device)</span>
                    </span>
                    <Button
                        v-if="!session.current"
                        variant="outline"
                        size="sm"
                        @click="emit('revokeSession', session.id)"
                        >Revoke</Button
                    >
                </li>
            </ul>
        </div>
        <div class="flex flex-col gap-3">
            <h2 class="text-lg font-semibold text-foreground">Recent security activity</h2>
            <ul class="divide-y divide-border rounded-lg border border-border bg-card">
                <li v-for="(row, index) in factor_activity" :key="index" class="px-4 py-3 text-sm text-foreground">
                    {{ row.at }}: {{ row.what }} ({{ factorKindLabels[row.kind as FactorKind] ?? row.kind }}){{
                        row.by_someone_else ? ', by someone else' : ''
                    }}
                </li>
                <li v-if="factor_activity.length === 0" class="px-4 py-3 text-sm text-muted-foreground">
                    Nothing yet.
                </li>
            </ul>
        </div>

        <div class="flex flex-col gap-3">
            <h2 class="text-lg font-semibold text-foreground">Connected apps</h2>
            <ul class="divide-y divide-border rounded-lg border border-border bg-card">
                <li v-for="app in mcp_apps" :key="app.id" class="flex items-center justify-between gap-4 px-4 py-3">
                    <span class="text-sm text-foreground"
                        >{{ app.name }}, connected {{ app.connected_at }}{{ app.revoked ? ' (revoked)' : '' }}</span
                    >
                    <Button v-if="!app.revoked" variant="outline" size="sm" @click="emit('revokeMcpApp', app.id)"
                        >Disconnect</Button
                    >
                </li>
            </ul>
        </div>
        <div class="flex flex-col gap-3">
            <h2 class="text-lg font-semibold text-foreground">API tokens</h2>
            <Banner v-if="new_secret" intent="success">
                Copy this token now, it is shown once: <code>{{ new_secret }}</code>
            </Banner>
            <ul class="divide-y divide-border rounded-lg border border-border bg-card">
                <li v-for="token in tokens" :key="token.id" class="flex items-center justify-between gap-4 px-4 py-3">
                    <span class="text-sm text-foreground"
                        >{{ token.name }}, expires {{ token.expires_at }}{{ token.revoked ? ' (revoked)' : '' }}</span
                    >
                    <Button v-if="!token.revoked" variant="outline" size="sm" @click="emit('revokeToken', token.id)"
                        >Revoke</Button
                    >
                </li>
            </ul>
            <form class="flex items-end gap-2" @submit.prevent="emit('createToken', form.name, Number(form.days))">
                <FormField label="Token name" required>
                    <TextInput v-model="form.name" />
                </FormField>
                <FormField label="Days it lasts" required>
                    <TextInput v-model="form.days" />
                </FormField>
                <Button type="submit">Make a token</Button>
            </form>
        </div>
    </section>
</template>
