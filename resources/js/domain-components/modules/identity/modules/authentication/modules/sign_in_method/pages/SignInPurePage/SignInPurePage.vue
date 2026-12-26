<!--
Purpose: Sign in
Who: a person coming to this service, with or without an account.
Job: sign in.
Reasons, in order:
  1. Sign in with the way they use (password, a link by email, a passkey, a provider).
  2. Ask for a new password.
Not here: making an account (Sign up, only where it is open).
-->
<script setup lang="ts">
import { reactive, watch } from 'vue';
import { Button } from '@/stock-components/primitives/Button';
import { TextInput } from '@/stock-components/primitives/TextInput';
import { FormField } from '@/stock-components/patterns/FormField';
import { GuestFrame } from '@/stock-components/patterns/GuestFrame';
import type { ComponentEnvironment } from '@/stock-components/lib/componentEnvironment';
import type { IdentityAuthenticationSignInMethodSignIn } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/generated/pages';

import { useTranslate } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/generated/translations';

const props = defineProps<
    IdentityAuthenticationSignInMethodSignIn & {
        componentEnvironment: ComponentEnvironment;
        /** Counts the server's answers: each one empties the password and nothing else, so a failed send keeps what was typed. */ answerCount?: number;
    }
>();
const t = useTranslate(() => props.componentEnvironment);

const emit = defineEmits<{
    password: [email: string, password: string];
    magicLink: [email: string];
    forgotPassword: [email: string];
    method: [href: string];
    passkey: [];
    signUp: [];
}>();

const form = reactive({ email: '', password: '' });
watch(
    () => props.answerCount,
    () => {
        form.password = '';
    },
);
</script>

<template>
    <GuestFrame :title="t('identity-authentication-sign-in-method-sign-in-sign-in')">
        <form v-if="password" class="flex flex-col gap-4" @submit.prevent="emit('password', form.email, form.password)">
            <FormField :label="t('identity-authentication-sign-in-method-sign-in-email')" required>
                <TextInput v-model="form.email" type="email" autocomplete="email" />
            </FormField>
            <FormField :label="t('identity-authentication-sign-in-method-sign-in-password')" required>
                <TextInput v-model="form.password" type="password" autocomplete="current-password" />
            </FormField>
            <div class="flex items-center gap-2">
                <Button type="submit">{{ t('identity-authentication-sign-in-method-sign-in-sign-in') }}</Button>
                <Button variant="ghost" @click="emit('forgotPassword', form.email)">{{
                    t('identity-authentication-sign-in-method-sign-in-forgot-password')
                }}</Button>
            </div>
        </form>
        <div v-if="magic_link" class="flex flex-col gap-2">
            <p class="text-sm text-muted-foreground">
                {{ t('identity-authentication-sign-in-method-sign-in-or-get-a-link-by') }}
            </p>
            <Button variant="outline" @click="emit('magicLink', form.email)">{{
                t('identity-authentication-sign-in-method-sign-in-email-me-a-sign-in')
            }}</Button>
        </div>
        <div v-if="passkey" class="flex flex-col gap-2">
            <Button variant="outline" @click="emit('passkey')">{{
                t('identity-authentication-sign-in-method-sign-in-sign-in-with-a-passkey')
            }}</Button>
        </div>
        <div v-if="method_buttons.length > 0" class="flex flex-col gap-2">
            <Button
                v-for="button in method_buttons"
                :key="button.href"
                variant="outline"
                @click="emit('method', button.href)"
            >
                {{ t('identity-authentication-sign-in-method-sign-in-continue-with', { provider: button.label }) }}
            </Button>
        </div>
        <Button v-if="sign_up_check.refusal === null" variant="ghost" @click="emit('signUp')">{{
            t('identity-authentication-sign-in-method-sign-in-create-an-account')
        }}</Button>
    </GuestFrame>
</template>
