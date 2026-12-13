<script setup lang="ts">
import { reactive } from 'vue';
import { Button } from '@/stock-components/primitives/Button';
import { TextInput } from '@/stock-components/primitives/TextInput';
import { FormField } from '@/stock-components/patterns/FormField';
import type { ComponentEnvironment } from '@/stock-components/lib/componentEnvironment';
import type { IdentityAuthenticationSignInMethodMobileSignIn } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/generated/pages';

defineProps<IdentityAuthenticationSignInMethodMobileSignIn & { componentEnvironment: ComponentEnvironment }>();

const emit = defineEmits<{ password: [email: string, password: string] }>();

const form = reactive({ email: '', password: '' });
</script>

<template>
    <section class="flex flex-col gap-4">
        <form v-if="password" class="flex flex-col gap-4" @submit.prevent="emit('password', form.email, form.password)">
            <FormField label="Email" required>
                <TextInput v-model="form.email" />
            </FormField>
            <FormField label="Password" required>
                <TextInput v-model="form.password" />
            </FormField>
            <Button type="submit" class="w-full">Sign in</Button>
        </form>
        <p v-else class="text-sm text-muted-foreground">Signing in with a password is switched off.</p>
    </section>
</template>
