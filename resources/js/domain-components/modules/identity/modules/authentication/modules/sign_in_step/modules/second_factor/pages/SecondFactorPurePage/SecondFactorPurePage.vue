<!--
Purpose: Verify it is you
Who: a person in the middle of signing in, asked to prove it a second way.
Job: prove it with a second factor, or set one up.
Reasons, in order:
  1. Use a factor they have (a code, a link, a passkey).
  2. Set up a first factor, where they have none.
Not here: changing their factors afterwards (Sign-in and security).
UX decisions: action-feedback.failed, action-feedback.worked, new-thing-wording.made-now
-->
<script setup lang="ts">
import { reactive, computed } from 'vue';
import { Banner } from '@/stock-components/primitives/Banner';
import { Button } from '@/stock-components/primitives/Button';
import { TextInput } from '@/stock-components/primitives/TextInput';
import { FormField } from '@/stock-components/patterns/FormField';
import { GuestFrame } from '@/stock-components/patterns/GuestFrame';
import type { ComponentEnvironment } from '@/stock-components/lib/componentEnvironment';
import {
    factorKindLabels as factorKindLabelsOf,
    svgDataUri,
} from '@/domain-components/modules/identity/modules/authentication/modules/factor/factorLabels';
import type { FactorKind } from '@/domain-components/modules/identity/modules/authentication/modules/factor/generated/pages';
import type { IdentityAuthenticationSignInStepSecondFactor } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_step/generated/pages';

import { PasskeyWaiting } from '@/domain-components/modules/identity/modules/authentication/components/PasskeyWaiting';
import { useTranslate } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_step/modules/second_factor/generated/translations';

/** What an authenticator app needs to be set up: the connected twin fetches it when the person asks. */
export type AuthenticatorSetupShown = { otpauth_uri: string; secret: string; qr_svg: string };

const props = defineProps<
    IdentityAuthenticationSignInStepSecondFactor & {
        componentEnvironment: ComponentEnvironment;
        /** Shown once set-up of an authenticator app has begun. */
        authenticatorSetup?: AuthenticatorSetupShown | null;
        /** Set once a code was sent to start setting up email codes. */
        emailCodeSent?: boolean;
        /** Why the last try did not work, when it did not. */
        problem?: 'did_not_work' | 'cannot_set_up' | null;
        /** A passkey request is waiting for the browser's window: it says so, with a Cancel. */
        passkeyWaiting?: boolean;
        /** A request is on its way (a code, a set-up): the buttons show it, so a slow one is not pressed twice. */
        processing?: boolean;
    }
>();
const t = useTranslate(() => props.componentEnvironment);
const problemText = computed(() =>
    props.problem === 'did_not_work'
        ? t('identity-authentication-sign-in-step-second-factor-second-factor-verify-that-did-not-work-try')
        : props.problem === 'cannot_set_up'
          ? t('identity-authentication-sign-in-step-second-factor-second-factor-setup-that-cannot-be-set-up')
          : null,
);
const kindLabels = computed(() => factorKindLabelsOf(() => props.componentEnvironment));

const emit = defineEmits<{
    send: [kind: FactorKind];
    verify: [kind: FactorKind, code: string];
    passkey: [];
    setupBegin: [kind: FactorKind];
    setupConfirm: [kind: FactorKind, code: string];
    passkeySetup: [name: string];
    cancelPasskey: [];
}>();

const codes = reactive<Record<string, string>>({});
const passkeyName = reactive({ value: '' });
</script>

<template>
    <GuestFrame
        :title="t('identity-authentication-sign-in-step-second-factor-second-factor-verify-it-s-you')"
        :description="
            factors.length > 0
                ? t('identity-authentication-sign-in-step-second-factor-use-one')
                : t('identity-authentication-sign-in-step-second-factor-set-up-one')
        "
    >
        <Banner v-if="problemText" intent="destructive">{{ problemText }}</Banner>
        <PasskeyWaiting
            v-if="passkeyWaiting"
            :component-environment="componentEnvironment"
            @cancel="emit('cancelPasskey')"
        />

        <div v-if="link_token && factors.length > 0" class="flex flex-col gap-2">
            <p class="text-sm text-muted-foreground">
                {{ t('identity-authentication-sign-in-step-second-factor-second-factor-you-opened-the-link-we') }}
            </p>
            <Button @click="emit('verify', 'email_link', link_token)">{{
                t('identity-authentication-sign-in-step-second-factor-second-factor-confirm-it-s-me')
            }}</Button>
        </div>

        <ul v-if="factors.length > 0" class="flex flex-col gap-4">
            <li
                v-for="factor in factors"
                :key="factor.id"
                class="flex flex-col gap-3 rounded-lg border border-border bg-card p-4"
            >
                <h2 class="text-sm font-semibold text-foreground">
                    {{ kindLabels[factor.kind] }}
                    <span class="font-normal text-muted-foreground">{{ factor.name }}</span>
                </h2>
                <Button v-if="factor.kind === 'passkey'" @click="emit('passkey')">{{
                    t('identity-authentication-sign-in-step-second-factor-second-factor-use-passkey')
                }}</Button>
                <template v-else>
                    <Button
                        v-if="factor.kind === 'email_code' || factor.kind === 'email_link'"
                        variant="outline"
                        @click="emit('send', factor.kind)"
                    >
                        {{
                            factor.kind === 'email_code'
                                ? t('identity-authentication-sign-in-step-second-factor-send-code')
                                : t('identity-authentication-sign-in-step-second-factor-send-link')
                        }}
                    </Button>
                    <form
                        v-if="factor.kind !== 'email_link'"
                        class="flex items-end gap-2"
                        @submit.prevent="emit('verify', factor.kind, codes[factor.id] ?? '')"
                    >
                        <FormField
                            :label="t('identity-authentication-sign-in-step-second-factor-second-factor-code')"
                            required
                        >
                            <TextInput v-model="codes[factor.id]" />
                        </FormField>
                        <Button type="submit" :loading="processing">{{
                            t('identity-authentication-sign-in-step-second-factor-second-factor-verify')
                        }}</Button>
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
                <h2 class="text-sm font-semibold text-foreground">{{ kindLabels[kind] }}</h2>

                <template v-if="kind === 'authenticator_code'">
                    <Button v-if="!authenticatorSetup" variant="outline" @click="emit('setupBegin', kind)">{{
                        t(
                            'identity-authentication-sign-in-step-second-factor-second-factor-set-up-an-authenticator-app',
                        )
                    }}</Button>
                    <div v-else class="flex flex-col gap-3">
                        <img
                            :src="svgDataUri(authenticatorSetup.qr_svg)"
                            :alt="
                                t(
                                    'identity-authentication-sign-in-step-second-factor-second-factor-qr-code-to-scan-with',
                                )
                            "
                            class="h-48 w-48 p-2"
                        />
                        <p class="text-sm text-muted-foreground">
                            {{
                                t(
                                    'identity-authentication-sign-in-step-second-factor-second-factor-or-type-this-secret-in',
                                )
                            }}
                            <code class="text-foreground">{{ authenticatorSetup.secret }}</code>
                        </p>
                        <form
                            class="flex items-end gap-2"
                            @submit.prevent="emit('setupConfirm', kind, codes[kind] ?? '')"
                        >
                            <FormField
                                :label="
                                    t(
                                        'identity-authentication-sign-in-step-second-factor-second-factor-code-from-the-app',
                                    )
                                "
                                required
                            >
                                <TextInput v-model="codes[kind]" />
                            </FormField>
                            <Button type="submit" :loading="processing">{{
                                t('identity-authentication-sign-in-step-second-factor-second-factor-finish')
                            }}</Button>
                        </form>
                    </div>
                </template>

                <template v-else-if="kind === 'email_code'">
                    <Button v-if="!emailCodeSent" variant="outline" @click="emit('setupBegin', kind)">{{
                        t('identity-authentication-sign-in-step-second-factor-second-factor-email-me-a-code')
                    }}</Button>
                    <form
                        v-else
                        class="flex items-end gap-2"
                        @submit.prevent="emit('setupConfirm', kind, codes[kind] ?? '')"
                    >
                        <FormField
                            :label="
                                t(
                                    'identity-authentication-sign-in-step-second-factor-second-factor-code-we-emailed-you',
                                )
                            "
                            required
                        >
                            <TextInput v-model="codes[kind]" />
                        </FormField>
                        <Button type="submit" :loading="processing">{{
                            t('identity-authentication-sign-in-step-second-factor-second-factor-finish')
                        }}</Button>
                    </form>
                </template>

                <form
                    v-else-if="kind === 'passkey'"
                    class="flex items-end gap-2"
                    @submit.prevent="emit('passkeySetup', passkeyName.value)"
                >
                    <FormField
                        :label="t('identity-authentication-sign-in-step-second-factor-second-factor-name-this-passkey')"
                    >
                        <TextInput v-model="passkeyName.value" />
                    </FormField>
                    <Button type="submit" :loading="processing">{{
                        t('identity-authentication-sign-in-step-second-factor-second-factor-create-passkey')
                    }}</Button>
                </form>
            </div>
        </div>

        <p v-else class="text-sm text-muted-foreground">
            {{ t('identity-authentication-sign-in-step-second-factor-second-factor-there-is-nothing-you-can') }}
        </p>
    </GuestFrame>
</template>
