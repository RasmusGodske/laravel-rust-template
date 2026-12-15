<script setup lang="ts">
import { reactive } from 'vue';
import { Button } from '@/stock-components/primitives/Button';
import { TextInput } from '@/stock-components/primitives/TextInput';
import { FormField } from '@/stock-components/patterns/FormField';
import { PageHeader } from '@/stock-components/patterns/PageHeader';
import type { ComponentEnvironment } from '@/stock-components/lib/componentEnvironment';
import type { IdentityAuthenticationSignInMethodSignIn } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/generated/pages';

defineProps<IdentityAuthenticationSignInMethodSignIn & { componentEnvironment: ComponentEnvironment }>();

const emit = defineEmits<{
    password: [email: string, password: string];
    magicLink: [email: string];
    forgotPassword: [email: string];
    oidc: [provider: string];
    passkey: [];
    signUp: [];
}>();

const form = reactive({ email: '', password: '' });
</script>

<template>
    <section class="mx-auto flex max-w-md flex-col gap-6">
        <PageHeader title="Sign in" />
        <form v-if="password" class="flex flex-col gap-4" @submit.prevent="emit('password', form.email, form.password)">
            <FormField label="Email" required>
                <TextInput v-model="form.email" />
            </FormField>
            <FormField label="Password" required>
                <TextInput v-model="form.password" />
            </FormField>
            <div class="flex items-center gap-2">
                <Button type="submit">Sign in</Button>
                <Button variant="ghost" @click="emit('forgotPassword', form.email)">Forgot password</Button>
            </div>
        </form>
        <div v-if="magic_link" class="flex flex-col gap-2">
            <p class="text-sm text-muted-foreground">Or get a link by email.</p>
            <Button variant="outline" @click="emit('magicLink', form.email)">Email me a sign-in link</Button>
        </div>
        <div v-if="passkey" class="flex flex-col gap-2">
            <Button variant="outline" @click="emit('passkey')">Sign in with a passkey</Button>
        </div>
        <div v-if="oidc_providers.length > 0" class="flex flex-col gap-2">
            <Button
                v-for="provider in oidc_providers"
                :key="provider"
                variant="outline"
                @click="emit('oidc', provider)"
            >
                Continue with {{ provider }}
            </Button>
        </div>
        <Button v-if="sign_up_check.refusal === null" variant="ghost" @click="emit('signUp')">Create an account</Button>
    </section>
</template>
