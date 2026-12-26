<script setup lang="ts">
import { reactive, watch } from 'vue';
import { Button } from '@/stock-components/primitives/Button';
import { Label } from '@/stock-components/primitives/Label';
import { TextInput } from '@/stock-components/primitives/TextInput';
import type { SignInPartProps } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/lib/signInPart';
import { useEmailGroupSubmit } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/lib/signInPart';
import type { PasswordSignInPartData } from './passwordSignInPartData';
import { useTranslate } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/modules/password/generated/translations';

/** The password's part of the sign-in page: the password field, with "Forgot password?" beside its label only where the mail really arrives, and Sign in. */
const props = defineProps<SignInPartProps<PasswordSignInPartData>>();
const emit = defineEmits<{ signIn: [password: string]; forgot: [] }>();
const t = useTranslate(() => props.componentEnvironment);

const form = reactive({ password: '' });
watch(
    () => props.answerCount,
    () => {
        form.password = '';
    },
);
useEmailGroupSubmit(() => emit('signIn', form.password));
</script>

<template>
    <div class="flex flex-col gap-4" data-testid="password-part">
        <div class="flex flex-col gap-1.5">
            <div class="flex items-baseline justify-between gap-2">
                <Label for="sign-in-password">{{
                    t('identity-authentication-sign-in-method-password-sign-in-part-password')
                }}</Label>
                <Button
                    v-if="data.forgot_password"
                    variant="link"
                    size="inline"
                    class="text-sm"
                    @click="emit('forgot')"
                    >{{ t('identity-authentication-sign-in-method-password-sign-in-part-forgot-password') }}</Button
                >
            </div>
            <TextInput
                id="sign-in-password"
                v-model="form.password"
                type="password"
                name="password"
                autocomplete="current-password"
                :invalid="Boolean(errors?.password)"
                :aria-describedby="errors?.password ? 'sign-in-password-error' : undefined"
            />
            <p
                v-if="errors?.password"
                id="sign-in-password-error"
                class="text-sm text-destructive"
                role="alert"
                data-testid="password-error"
            >
                {{ errors.password }}
            </p>
        </div>
        <Button
            :type="primary ? 'submit' : 'button'"
            :variant="primary ? undefined : 'outline'"
            class="w-full"
            @click="primary ? undefined : emit('signIn', form.password)"
            >{{ t('identity-authentication-sign-in-method-password-sign-in-part-sign-in') }}</Button
        >
    </div>
</template>
