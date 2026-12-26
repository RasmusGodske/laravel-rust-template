<script setup lang="ts">
import { Button } from '@/stock-components/primitives/Button';
import type { SignInPartProps } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/lib/signInPart';
import { useEmailGroupSubmit } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/lib/signInPart';
import { useTranslate } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/modules/magic_link/generated/translations';

/**
 * The email link's part of the sign-in page: it asks for a link to the address in the email group. The first way of the group is its main button, full width;
 * after a password it is a quiet link below.
 */
const props = defineProps<SignInPartProps<Record<string, never>>>();
const emit = defineEmits<{ request: [email: string] }>();
const t = useTranslate(() => props.componentEnvironment);
useEmailGroupSubmit(() => {
    if (props.primary) emit('request', props.email);
});
</script>

<template>
    <div class="flex flex-col gap-2" data-testid="email-link-part">
        <Button
            :type="primary ? 'submit' : 'button'"
            :variant="primary ? undefined : 'link'"
            :class="primary ? 'w-full' : 'self-center'"
            @click="primary ? undefined : emit('request', email)"
            >{{
                primary
                    ? t('identity-authentication-sign-in-method-magic-link-sign-in-part-email-me-a-link')
                    : t('identity-authentication-sign-in-method-magic-link-sign-in-part-email-me-a-link-instead')
            }}</Button
        >
    </div>
</template>
