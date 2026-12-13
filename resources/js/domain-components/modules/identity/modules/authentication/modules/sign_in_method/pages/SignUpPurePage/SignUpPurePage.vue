<script setup lang="ts">
import { reactive } from 'vue';
import { Button } from '@/stock-components/primitives/Button';
import { TextInput } from '@/stock-components/primitives/TextInput';
import { FormField } from '@/stock-components/patterns/FormField';
import { PageHeader } from '@/stock-components/patterns/PageHeader';
import type { ComponentEnvironment } from '@/stock-components/lib/componentEnvironment';
import type { IdentityAuthenticationSignInMethodSignUp } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/generated/pages';

defineProps<IdentityAuthenticationSignInMethodSignUp & { componentEnvironment: ComponentEnvironment }>();

const emit = defineEmits<{ submit: [name: string, email: string, password: string] }>();
const form = reactive({ name: '', email: '', password: '' });
</script>

<template>
    <section class="mx-auto flex max-w-md flex-col gap-6">
        <PageHeader title="Create an account" />
        <form class="flex flex-col gap-4" @submit.prevent="emit('submit', form.name, form.email, form.password)">
            <FormField label="Name" required>
                <TextInput v-model="form.name" />
            </FormField>
            <FormField label="Email" required>
                <TextInput v-model="form.email" />
            </FormField>
            <FormField v-if="password" label="Password" hint="At least 10 characters.">
                <TextInput v-model="form.password" />
            </FormField>
            <Button type="submit">Create account</Button>
        </form>
    </section>
</template>
