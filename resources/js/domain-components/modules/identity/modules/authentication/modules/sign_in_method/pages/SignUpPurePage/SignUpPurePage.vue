<!--
Purpose: Create an account
Who: a person coming to this service for the first time, where anyone may sign up.
Job: make an account.
Reasons, in order:
  1. Give the name and the email.
  2. Give what each way that signs an account up asks for (a password).
UX decisions: new-thing-wording.made-now, action-feedback.failed
Not here: signing in (the other page).
-->
<script setup lang="ts">
import { provide, reactive } from 'vue';
import { Button } from '@/stock-components/primitives/Button';
import { TextInput } from '@/stock-components/primitives/TextInput';
import { FormField } from '@/stock-components/patterns/FormField';
import { GuestFrame } from '@/stock-components/patterns/GuestFrame';
import type { ComponentEnvironment } from '@/stock-components/lib/componentEnvironment';
import type { IdentityAuthenticationSignInMethodSignUp } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/generated/pages';
import { signUpFormKey } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/lib/signInPart';
import type { SignInParts } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/lib/signInPart';
import { useTranslate } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/generated/translations';

const props = defineProps<
    IdentityAuthenticationSignInMethodSignUp & {
        /** The part of the page of each method, by key: found by the connected page in each method's own folder. */
        parts: SignInParts;
        componentEnvironment: ComponentEnvironment;
        /** Counts the server's answers: each one empties the secrets (a password) and nothing else, so a failed send keeps what was typed. */ answerCount?: number;
        /** The form is being sent: the button shows it. */
        processing?: boolean;
        /** What the server refused at each field, by the field's name. */
        errors?: Record<string, string>;
    }
>();
const t = useTranslate(() => props.componentEnvironment);

const emit = defineEmits<{ submit: [name: string, email: string, fields: Record<string, string>] }>();
const form = reactive({ name: '', email: '' });
/** What the ways' parts hold, by the name the server's form takes it under. */
const fields = reactive<Record<string, string>>({});
provide(signUpFormKey, { fields });
</script>

<template>
    <GuestFrame :title="t('identity-authentication-sign-in-method-sign-up-create-an-account')">
        <form class="flex flex-col gap-4" @submit.prevent="emit('submit', form.name, form.email, { ...fields })">
            <FormField
                :label="t('identity-authentication-sign-in-method-sign-up-name')"
                :hint="t('identity-authentication-sign-in-method-sign-up-name-hint')"
                :error="errors?.name"
            >
                <TextInput v-model="form.name" />
            </FormField>
            <FormField
                :label="t('identity-authentication-sign-in-method-sign-up-email')"
                :hint="t('identity-authentication-sign-in-method-sign-up-email-hint')"
                :error="errors?.email"
            >
                <TextInput v-model="form.email" type="email" autocomplete="email" />
            </FormField>
            <template v-for="way in ways" :key="way.key">
                <component
                    :is="parts[way.key].component"
                    v-if="parts[way.key] && parts[way.key].parse(way.data) !== null"
                    :data="parts[way.key].parse(way.data)"
                    email=""
                    :primary="false"
                    :answer-count="answerCount ?? 0"
                    :errors="errors ?? {}"
                    :component-environment="componentEnvironment"
                />
                <p v-else class="text-sm text-destructive" role="alert" data-testid="way-without-part">
                    {{ t('identity-authentication-sign-in-method-sign-in-a-way-could-not-be-shown', { way: way.key }) }}
                </p>
            </template>
            <Button type="submit" :loading="processing">{{
                t('identity-authentication-sign-in-method-sign-up-create-account')
            }}</Button>
        </form>
    </GuestFrame>
</template>
