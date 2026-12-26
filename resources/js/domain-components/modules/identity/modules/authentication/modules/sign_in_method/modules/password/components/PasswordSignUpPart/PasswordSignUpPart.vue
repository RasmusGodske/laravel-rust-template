<script setup lang="ts">
import { inject, watch } from 'vue';
import { TextInput } from '@/stock-components/primitives/TextInput';
import { FormField } from '@/stock-components/patterns/FormField';
import { signUpFormKey } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/lib/signInPart';
import type { SignInPartProps } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/lib/signInPart';
import type { PasswordSignUpPartData } from './passwordSignUpPartData';
import { useTranslate } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/modules/password/generated/translations';

/** The password's part of the sign-up page: the field, kept in the form the page sends under the name the server's form takes it (`password`). Emptied when a send is answered. */
const props = defineProps<SignInPartProps<PasswordSignUpPartData>>();
const t = useTranslate(() => props.componentEnvironment);
const form = inject(signUpFormKey, { fields: {} as Record<string, string> });
form.fields.password ??= '';
watch(
    () => props.answerCount,
    () => {
        form.fields.password = '';
    },
);
</script>

<template>
    <FormField
        :error="errors?.password"
        :label="t('identity-authentication-sign-in-method-password-sign-up-part-password')"
        :hint="
            t('identity-authentication-sign-in-method-password-sign-up-part-at-least-n-characters', {
                count: data.min_length,
            })
        "
    >
        <TextInput v-model="form.fields.password" type="password" name="password" autocomplete="new-password" />
    </FormField>
</template>
