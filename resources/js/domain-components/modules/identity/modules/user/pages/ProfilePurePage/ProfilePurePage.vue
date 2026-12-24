<!--
Purpose: Personal settings
Who: a person signed in to this service, looking after their own account.
Job: change the name they are known by.
Reasons, in order:
  1. Change the name shown for them.
  2. See which email the account is for.
Not here: how they sign in and prove it is them (Security).
UX decisions: action-feedback.worked, action-feedback.failed
-->
<script setup lang="ts">
import { ref } from 'vue';
import { Button } from '@/stock-components/primitives/Button';
import { TextInput } from '@/stock-components/primitives/TextInput';
import { FormField } from '@/stock-components/patterns/FormField';
import { PageHeader } from '@/stock-components/patterns/PageHeader';
import type { ComponentEnvironment } from '@/stock-components/lib/componentEnvironment';
import type { IdentityUserProfile } from '@/domain-components/modules/identity/modules/user/generated/pages';

import { useTranslate } from '@/domain-components/modules/identity/modules/user/generated/translations';

const props = withDefaults(
    defineProps<
        IdentityUserProfile & {
            /** What the server refused, by field: shown at the field and kept until it is put right (`action-feedback.failed`). */
            errors?: Partial<Record<'name', string>>;
            componentEnvironment: ComponentEnvironment;
        }
    >(),
    { errors: () => ({}) },
);
const t = useTranslate(() => props.componentEnvironment);

const emit = defineEmits<{ submit: [name: string] }>();
const name = ref(props.name);
</script>

<template>
    <section class="flex max-w-xl flex-col gap-6">
        <PageHeader :title="t('identity-user-profile-personal-settings')" :description="email" />
        <form class="flex flex-col gap-4" @submit.prevent="emit('submit', name)">
            <FormField :label="t('identity-user-profile-name')" :error="errors.name" required>
                <TextInput v-model="name" />
            </FormField>
            <Button type="submit">{{ t('identity-user-profile-save') }}</Button>
        </form>
    </section>
</template>
