<!--
Purpose: Create an account
Who: a person coming to this service for the first time, where anyone may sign up.
Job: make an account.
Reasons, in order:
  1. Give the name and the email.
  2. Choose a password.
Not here: signing in (the other page).
-->
<script setup lang="ts">
import { reactive, watch } from 'vue';
import { Button } from '@/stock-components/primitives/Button';
import { TextInput } from '@/stock-components/primitives/TextInput';
import { FormField } from '@/stock-components/patterns/FormField';
import { GuestFrame } from '@/stock-components/patterns/GuestFrame';
import type { ComponentEnvironment } from '@/stock-components/lib/componentEnvironment';
import type { IdentityAuthenticationSignInMethodSignUp } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/generated/pages';

import { useTranslate } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/generated/translations';

const props = defineProps<
    IdentityAuthenticationSignInMethodSignUp & {
        componentEnvironment: ComponentEnvironment;
        /** Counts the server's answers: each one empties the password and nothing else, so a failed send keeps what was typed. */ answerCount?: number;
    }
>();
const t = useTranslate(() => props.componentEnvironment);

const emit = defineEmits<{ submit: [name: string, email: string, password: string] }>();
const form = reactive({ name: '', email: '', password: '' });
watch(
    () => props.answerCount,
    () => {
        form.password = '';
    },
);
</script>

<template>
    <GuestFrame :title="t('identity-authentication-sign-in-method-sign-up-create-an-account')">
        <form class="flex flex-col gap-4" @submit.prevent="emit('submit', form.name, form.email, form.password)">
            <FormField
                :label="t('identity-authentication-sign-in-method-sign-up-name')"
                :hint="t('identity-authentication-sign-in-method-sign-up-name-hint')"
                required
            >
                <TextInput v-model="form.name" />
            </FormField>
            <FormField
                :label="t('identity-authentication-sign-in-method-sign-up-email')"
                :hint="t('identity-authentication-sign-in-method-sign-up-email-hint')"
                required
            >
                <TextInput v-model="form.email" type="email" autocomplete="email" />
            </FormField>
            <FormField
                v-if="password"
                :label="t('identity-authentication-sign-in-method-sign-up-password')"
                :hint="t('identity-authentication-sign-in-method-sign-up-at-least-10-characters')"
            >
                <TextInput v-model="form.password" type="password" autocomplete="new-password" />
            </FormField>
            <Button type="submit">{{ t('identity-authentication-sign-in-method-sign-up-create-account') }}</Button>
        </form>
    </GuestFrame>
</template>
