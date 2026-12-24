<!--
Purpose: Invite a user
Who: an admin of this service, bringing in a person.
Job: invite one person, who then gets their own account.
Reasons, in order:
  1. Give the name and the email of the person.
  2. Say whether they are an admin from the start (optional).
Not here: the people already here (Users).
-->
<script setup lang="ts">
import { UserPlus } from 'lucide-vue-next';
import { reactive } from 'vue';
import { Button } from '@/stock-components/primitives/Button';
import { Checkbox } from '@/stock-components/primitives/Checkbox';
import { TextInput } from '@/stock-components/primitives/TextInput';
import { FormField } from '@/stock-components/patterns/FormField';
import { IndexFrame } from '@/stock-components/patterns/IndexFrame';
import type { ComponentEnvironment } from '@/stock-components/lib/componentEnvironment';
import type { IdentityUserUserInvite } from '@/domain-components/modules/identity/modules/user/generated/pages';

import { useTranslate } from '@/domain-components/modules/identity/modules/user/generated/translations';

const props = defineProps<
    IdentityUserUserInvite & {
        errors: Partial<Record<'name' | 'email' | 'make_admin', string>>;
        processing: boolean;
        componentEnvironment: ComponentEnvironment;
    }
>();
const t = useTranslate(() => props.componentEnvironment);

const emit = defineEmits<{
    invite: [values: { name: string; email: string; make_admin: boolean }];
}>();

const values = reactive({ name: '', email: '', make_admin: false });
</script>

<template>
    <IndexFrame :title="t('identity-user-users-invite-a-user')" :description="t('identity-user-invite-description')">
        <template #icon><UserPlus class="size-5" /></template>
        <form
            v-if="invite_check.refusal === null"
            class="flex max-w-xl flex-col gap-5 rounded-lg border border-border bg-card p-6"
            @submit.prevent="emit('invite', { ...values })"
        >
            <FormField :label="t('identity-user-users-name')" :error="errors.name" required>
                <TextInput v-model="values.name" />
            </FormField>
            <FormField :label="t('identity-user-users-email')" :error="errors.email" required>
                <TextInput v-model="values.email" />
            </FormField>
            <FormField
                :label="t('identity-user-users-admin')"
                :hint="t('identity-user-invite-admin-hint')"
                :error="errors.make_admin"
            >
                <Checkbox v-model="values.make_admin" />
            </FormField>
            <div>
                <Button type="submit" :loading="processing">{{ t('identity-user-users-invite') }}</Button>
            </div>
        </form>
        <p v-else class="text-sm text-muted-foreground">{{ invite_check.refusal.message }}</p>
    </IndexFrame>
</template>
