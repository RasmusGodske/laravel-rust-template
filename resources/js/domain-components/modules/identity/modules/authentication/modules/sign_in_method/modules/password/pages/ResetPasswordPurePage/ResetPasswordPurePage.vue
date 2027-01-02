<!--
Purpose: Choose a new password
Who: a person who asked to reset their password and opened the link.
Job: set a new password.
Reasons, in order:
  1. Choose the new password.
Not here: signing in (the other page).
UX decisions: action-feedback.failed, action-feedback.worked
-->
<script setup lang="ts">
import { ref, watch } from 'vue';
import { Button } from '@/stock-components/primitives/Button';
import { TextInput } from '@/stock-components/primitives/TextInput';
import { FormField } from '@/stock-components/patterns/FormField';
import { GuestFrame } from '@/stock-components/patterns/GuestFrame';
import type { ComponentEnvironment } from '@/stock-components/lib/componentEnvironment';
import type { IdentityAuthenticationSignInMethodPasswordResetPassword } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/modules/password/generated/pages';

import { useTranslate } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/modules/password/generated/translations';

const props = defineProps<
    IdentityAuthenticationSignInMethodPasswordResetPassword & {
        componentEnvironment: ComponentEnvironment;
        /** Counts the server's answers: each one empties the password and nothing else. */
        answerCount?: number;
        /** The new password is being sent: the button shows it. */
        processing?: boolean;
        /** What the server refused at each field, by the field's name. */
        errors?: Record<string, string>;
    }
>();
const t = useTranslate(() => props.componentEnvironment);

const emit = defineEmits<{ submit: [password: string] }>();
const password = ref('');
watch(
    () => props.answerCount,
    () => {
        password.value = '';
    },
);
</script>

<template>
    <GuestFrame :title="t('identity-authentication-sign-in-method-password-reset-password-choose-a-new-password')">
        <form v-if="usable" class="flex flex-col gap-4" @submit.prevent="emit('submit', password)">
            <FormField
                :label="t('identity-authentication-sign-in-method-password-reset-password-new-password')"
                :hint="t('identity-authentication-sign-in-method-password-reset-password-at-least-10-characters')"
                :error="errors?.password"
            >
                <TextInput v-model="password" type="password" autocomplete="new-password" />
            </FormField>
            <Button type="submit" :loading="processing">{{
                t('identity-authentication-sign-in-method-password-reset-password-save-password')
            }}</Button>
        </form>
        <p v-else class="text-sm text-muted-foreground">
            {{ t('identity-authentication-sign-in-method-password-reset-password-this-link-no-longer-works') }}
        </p>
    </GuestFrame>
</template>
