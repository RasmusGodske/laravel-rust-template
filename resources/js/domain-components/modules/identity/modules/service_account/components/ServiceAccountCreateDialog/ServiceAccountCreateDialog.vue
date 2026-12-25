<!--
Purpose: Create one service account, in a dialog opened from the list.
Who: an admin of this service, setting up a machine that will act on its behalf.
Job: make one service account.
Reasons, in order:
  1. Give it a name that says what it is for.
  2. Finish: "Create service account".
Not here: its tokens (made after, from the row's Actions) and the list (the dialog opens over it).
UX decisions: form-placement.small, new-thing-wording.made-now, action-feedback.failed
-->
<script setup lang="ts">
import { ref, watch } from 'vue';
import { Button } from '@/stock-components/primitives/Button';
import { TextInput } from '@/stock-components/primitives/TextInput';
import { FormDialog } from '@/stock-components/patterns/FormDialog';
import { FormField } from '@/stock-components/patterns/FormField';
import type { ComponentEnvironment } from '@/stock-components/lib/componentEnvironment';

import { useTranslate } from '@/domain-components/modules/identity/modules/service_account/generated/translations';

const props = withDefaults(
    defineProps<{
        /** What the server refused, by field: shown at the field and kept until it is put right. */
        errors?: Partial<Record<'name', string>>;
        processing?: boolean;
        componentEnvironment: ComponentEnvironment;
    }>(),
    { errors: () => ({}), processing: false },
);
const t = useTranslate(() => props.componentEnvironment);

const emit = defineEmits<{ submit: [name: string] }>();
const open = defineModel<boolean>({ default: false });

const name = ref('');
watch(open, (isOpen) => {
    if (isOpen) name.value = '';
});
</script>

<template>
    <FormDialog
        v-model="open"
        ux-decision="form-placement.small"
        :title="t('identity-service-account-service-accounts-new-service-account')"
        :description="t('identity-service-account-service-accounts-new-description')"
        :component-environment="componentEnvironment"
    >
        <form id="service-account-create-dialog" class="flex flex-col gap-4" @submit.prevent="emit('submit', name)">
            <FormField
                :label="t('identity-service-account-service-accounts-name')"
                :hint="t('identity-service-account-service-accounts-name-hint')"
                :error="errors.name"
                required
            >
                <TextInput v-model="name" />
            </FormField>
        </form>
        <template #footer>
            <Button type="submit" form="service-account-create-dialog" :loading="processing">{{
                t('identity-service-account-service-accounts-new-service-account')
            }}</Button>
        </template>
    </FormDialog>
</template>
