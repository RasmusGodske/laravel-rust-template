<!--
Purpose: Sign in on the phone
Who: a person on a phone, coming to this service.
Job: sign in.
Reasons, in order:
  1. Sign in with the way they use.
Not here: making an account.
-->
<script setup lang="ts">
import { reactive, watch } from 'vue';
import { Button } from '@/stock-components/primitives/Button';
import { TextInput } from '@/stock-components/primitives/TextInput';
import { FormField } from '@/stock-components/patterns/FormField';
import type { ComponentEnvironment } from '@/stock-components/lib/componentEnvironment';
import type { IdentityAuthenticationSignInMethodMobileSignIn } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/generated/pages';

import { useTranslate } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/generated/translations';

const props = defineProps<
    IdentityAuthenticationSignInMethodMobileSignIn & {
        componentEnvironment: ComponentEnvironment;
        /** Counts the server's answers: each one empties the password and nothing else. */
        answerCount?: number;
    }
>();
const t = useTranslate(() => props.componentEnvironment);

const emit = defineEmits<{ password: [email: string, password: string] }>();

const form = reactive({ email: '', password: '' });
watch(
    () => props.answerCount,
    () => {
        form.password = '';
    },
);
</script>

<template>
    <section class="flex flex-col gap-4">
        <form v-if="password" class="flex flex-col gap-4" @submit.prevent="emit('password', form.email, form.password)">
            <FormField :label="t('identity-authentication-sign-in-method-mobile-sign-in-email')" required>
                <TextInput v-model="form.email" type="email" autocomplete="email" />
            </FormField>
            <FormField :label="t('identity-authentication-sign-in-method-mobile-sign-in-password')" required>
                <TextInput v-model="form.password" type="password" autocomplete="current-password" />
            </FormField>
            <Button type="submit" class="w-full">{{
                t('identity-authentication-sign-in-method-mobile-sign-in-sign-in')
            }}</Button>
        </form>
        <p v-else class="text-sm text-muted-foreground">
            {{ t('identity-authentication-sign-in-method-mobile-sign-in-signing-in-with-a-password') }}
        </p>
    </section>
</template>
