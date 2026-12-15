<script setup lang="ts">
import { reactive } from 'vue';
import { Banner } from '@/stock-components/primitives/Banner';
import { Button } from '@/stock-components/primitives/Button';
import { TextInput } from '@/stock-components/primitives/TextInput';
import { FormField } from '@/stock-components/patterns/FormField';
import { PageHeader } from '@/stock-components/patterns/PageHeader';
import type { ComponentEnvironment } from '@/stock-components/lib/componentEnvironment';
import {
    factorKindLabels,
    svgDataUri,
} from '@/domain-components/modules/identity/modules/authentication/modules/factor/factorLabels';
import type { FactorKind } from '@/domain-components/modules/identity/modules/authentication/modules/factor/generated/pages';
import type { IdentityAuthenticationSignInStepSecondFactor } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_step/generated/pages';

/** What an authenticator app needs to be set up: the connected twin fetches it when the person asks. */
export type AuthenticatorSetupShown = { otpauth_uri: string; secret: string; qr_svg: string };

defineProps<
    IdentityAuthenticationSignInStepSecondFactor & {
        componentEnvironment: ComponentEnvironment;
        /** Shown once set-up of an authenticator app has begun. */
        authenticatorSetup?: AuthenticatorSetupShown | null;
        /** Set once a code was sent to start setting up email codes. */
        emailCodeSent?: boolean;
        /** Why the last try did not work, when it did not. */
        message?: string | null;
    }
>();

const emit = defineEmits<{
    send: [kind: FactorKind];
    verify: [kind: FactorKind, code: string];
    passkey: [];
    setupBegin: [kind: FactorKind];
    setupConfirm: [kind: FactorKind, code: string];
    passkeySetup: [name: string];
}>();

const codes = reactive<Record<string, string>>({});
const passkeyName = reactive({ value: '' });
</script>

<template>
    <section class="mx-auto flex max-w-md flex-col gap-6">
        <PageHeader
            title="Verify it's you"
            :description="
                factors.length > 0
                    ? 'Use one of the ways you set up, to finish signing in.'
                    : 'Set up a second way to prove it is you, to finish signing in.'
            "
        />

        <Banner v-if="message" intent="destructive">{{ message }}</Banner>

        <div v-if="link_token && factors.length > 0" class="flex flex-col gap-2">
            <p class="text-sm text-muted-foreground">You opened the link we emailed you.</p>
            <Button @click="emit('verify', 'email_link', link_token)">Confirm it's me</Button>
        </div>

        <ul v-if="factors.length > 0" class="flex flex-col gap-4">
            <li
                v-for="factor in factors"
                :key="factor.id"
                class="flex flex-col gap-3 rounded-lg border border-border bg-card p-4"
            >
                <h2 class="text-sm font-semibold text-foreground">
                    {{ factorKindLabels[factor.kind] }}
                    <span class="font-normal text-muted-foreground">{{ factor.name }}</span>
                </h2>
                <Button v-if="factor.kind === 'passkey'" @click="emit('passkey')">Use passkey</Button>
                <template v-else>
                    <Button
                        v-if="factor.kind === 'email_code' || factor.kind === 'email_link'"
                        variant="outline"
                        @click="emit('send', factor.kind)"
                    >
                        {{ factor.kind === 'email_code' ? 'Send me a code' : 'Email me a link' }}
                    </Button>
                    <form
                        v-if="factor.kind !== 'email_link'"
                        class="flex items-end gap-2"
                        @submit.prevent="emit('verify', factor.kind, codes[factor.id] ?? '')"
                    >
                        <FormField label="Code" required>
                            <TextInput v-model="codes[factor.id]" />
                        </FormField>
                        <Button type="submit">Verify</Button>
                    </form>
                </template>
            </li>
        </ul>

        <div v-else-if="setup_kinds.length > 0" class="flex flex-col gap-4">
            <div
                v-for="kind in setup_kinds"
                :key="kind"
                class="flex flex-col gap-3 rounded-lg border border-border bg-card p-4"
            >
                <h2 class="text-sm font-semibold text-foreground">{{ factorKindLabels[kind] }}</h2>

                <template v-if="kind === 'authenticator_code'">
                    <Button v-if="!authenticatorSetup" variant="outline" @click="emit('setupBegin', kind)"
                        >Set up an authenticator app</Button
                    >
                    <div v-else class="flex flex-col gap-3">
                        <img
                            :src="svgDataUri(authenticatorSetup.qr_svg)"
                            alt="QR code to scan with your authenticator app"
                            class="h-48 w-48 p-2"
                        />
                        <p class="text-sm text-muted-foreground">
                            Or type this secret in:
                            <code class="text-foreground">{{ authenticatorSetup.secret }}</code>
                        </p>
                        <form
                            class="flex items-end gap-2"
                            @submit.prevent="emit('setupConfirm', kind, codes[kind] ?? '')"
                        >
                            <FormField label="Code from the app" required>
                                <TextInput v-model="codes[kind]" />
                            </FormField>
                            <Button type="submit">Finish</Button>
                        </form>
                    </div>
                </template>

                <template v-else-if="kind === 'email_code'">
                    <Button v-if="!emailCodeSent" variant="outline" @click="emit('setupBegin', kind)"
                        >Email me a code</Button
                    >
                    <form
                        v-else
                        class="flex items-end gap-2"
                        @submit.prevent="emit('setupConfirm', kind, codes[kind] ?? '')"
                    >
                        <FormField label="Code we emailed you" required>
                            <TextInput v-model="codes[kind]" />
                        </FormField>
                        <Button type="submit">Finish</Button>
                    </form>
                </template>

                <form
                    v-else-if="kind === 'passkey'"
                    class="flex items-end gap-2"
                    @submit.prevent="emit('passkeySetup', passkeyName.value)"
                >
                    <FormField label="Name this passkey">
                        <TextInput v-model="passkeyName.value" />
                    </FormField>
                    <Button type="submit">Create passkey</Button>
                </form>
            </div>
        </div>

        <p v-else class="text-sm text-muted-foreground">
            There is nothing you can use here yet. Ask an administrator to reset your two-factor.
        </p>
    </section>
</template>
