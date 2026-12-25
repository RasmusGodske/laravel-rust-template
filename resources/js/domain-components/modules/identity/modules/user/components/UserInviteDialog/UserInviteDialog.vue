<!--
Purpose: Invite one person, in a dialog opened from the list of users.
Who: an admin of this service, bringing in a person.
Job: invite one person, who then gets their own account.
Reasons, in order:
  1. Give the name and the email of the person.
  2. Say whether they are an admin from the start (optional).
  3. Finish: "Invite" (the word is the invitation that goes out, not "Create").
Not here: the people already here (the list the dialog opens over).
UX decisions: form-placement.small, action-feedback.failed
-->
<script setup lang="ts">
import { reactive, watch } from 'vue';
import { Button } from '@/stock-components/primitives/Button';
import { Checkbox } from '@/stock-components/primitives/Checkbox';
import { TextInput } from '@/stock-components/primitives/TextInput';
import { FormDialog } from '@/stock-components/patterns/FormDialog';
import { FormField } from '@/stock-components/patterns/FormField';
import type { ComponentEnvironment } from '@/stock-components/lib/componentEnvironment';

import { useTranslate } from '@/domain-components/modules/identity/modules/user/generated/translations';

interface InviteValues {
    name: string;
    email: string;
    make_admin: boolean;
}

const props = withDefaults(
    defineProps<{
        /** What the server refused, by field: shown at the field and kept until it is put right. */
        errors?: Partial<Record<keyof InviteValues, string>>;
        processing?: boolean;
        componentEnvironment: ComponentEnvironment;
    }>(),
    { errors: () => ({}), processing: false },
);
const t = useTranslate(() => props.componentEnvironment);

const emit = defineEmits<{ submit: [values: InviteValues] }>();
const open = defineModel<boolean>({ default: false });

const values = reactive<InviteValues>({ name: '', email: '', make_admin: false });
watch(open, (isOpen) => {
    if (isOpen) Object.assign(values, { name: '', email: '', make_admin: false });
});
</script>

<template>
    <FormDialog
        v-model="open"
        ux-decision="form-placement.small"
        :title="t('identity-user-users-invite-a-user')"
        :description="t('identity-user-invite-description')"
        :component-environment="componentEnvironment"
    >
        <form id="user-invite-dialog" class="flex flex-col gap-4" @submit.prevent="emit('submit', { ...values })">
            <FormField
                :label="t('identity-user-users-name')"
                :hint="t('identity-user-invite-name-hint')"
                :error="errors.name"
                required
            >
                <TextInput v-model="values.name" />
            </FormField>
            <FormField
                :label="t('identity-user-users-email')"
                :hint="t('identity-user-invite-email-hint')"
                :error="errors.email"
                required
            >
                <TextInput v-model="values.email" type="email" autocomplete="off" />
            </FormField>
            <FormField
                :label="t('identity-user-users-admin')"
                :hint="t('identity-user-invite-admin-hint')"
                :error="errors.make_admin"
            >
                <Checkbox v-model="values.make_admin" />
            </FormField>
        </form>
        <template #footer>
            <Button type="submit" form="user-invite-dialog" :loading="processing">{{
                t('identity-user-users-invite')
            }}</Button>
        </template>
    </FormDialog>
</template>
