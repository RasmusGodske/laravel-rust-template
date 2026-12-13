<script setup lang="ts">
import { ref } from 'vue';
import { Button } from '@/stock-components/primitives/Button';
import { TextInput } from '@/stock-components/primitives/TextInput';
import { FormField } from '@/stock-components/patterns/FormField';
import { PageHeader } from '@/stock-components/patterns/PageHeader';
import type { ComponentEnvironment } from '@/stock-components/lib/componentEnvironment';
import type { IdentityAuthenticationSignInMethodPasswordResetPassword } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/modules/password/generated/pages';

defineProps<IdentityAuthenticationSignInMethodPasswordResetPassword & { componentEnvironment: ComponentEnvironment }>();

const emit = defineEmits<{ submit: [password: string] }>();
const password = ref('');
</script>

<template>
    <section class="mx-auto flex max-w-md flex-col gap-6">
        <PageHeader title="Choose a new password" />
        <form v-if="usable" class="flex flex-col gap-4" @submit.prevent="emit('submit', password)">
            <FormField label="New password" hint="At least 10 characters." required>
                <TextInput v-model="password" />
            </FormField>
            <Button type="submit">Save password</Button>
        </form>
        <p v-else class="text-sm text-muted-foreground">This link no longer works. Ask for a new one.</p>
    </section>
</template>
