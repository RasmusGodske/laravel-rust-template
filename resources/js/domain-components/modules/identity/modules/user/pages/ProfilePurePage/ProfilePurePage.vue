<!--
Purpose: Personal settings
Who: a person signed in to this service, looking after their own account.
Job: change the name they are known by.
Reasons, in order:
  1. Change the name shown for them.
  2. See which email the account is for.
Not here: how they sign in and prove it is them (Sign-in and security).
UX decisions: action-feedback.worked, action-feedback.failed
-->
<script setup lang="ts">
import { UserRound } from 'lucide-vue-next';
import { ref } from 'vue';
import { TextInput } from '@/stock-components/primitives/TextInput';
import { FormField } from '@/stock-components/patterns/FormField';
import { FormPanel } from '@/stock-components/patterns/FormPanel';
import { IndexFrame } from '@/stock-components/patterns/IndexFrame';
import type { ComponentEnvironment } from '@/stock-components/lib/componentEnvironment';
import type { IdentityUserProfile } from '@/domain-components/modules/identity/modules/user/generated/pages';

import { useTranslate } from '@/domain-components/modules/identity/modules/user/generated/translations';

const props = withDefaults(
    defineProps<
        IdentityUserProfile & {
            /** What the server refused, by field: shown at the field and kept until it is put right (`action-feedback.failed`). */
            errors?: Partial<Record<'name', string>>;
            processing?: boolean;
            componentEnvironment: ComponentEnvironment;
        }
    >(),
    { errors: () => ({}), processing: false },
);
const t = useTranslate(() => props.componentEnvironment);

const emit = defineEmits<{ submit: [name: string] }>();
const name = ref(props.name);
</script>

<template>
    <IndexFrame :title="t('identity-user-profile-personal-settings')" :description="email">
        <template #icon><UserRound class="size-5" /></template>
        <FormPanel
            :submit-label="t('identity-user-profile-save')"
            :processing="processing"
            @submit="emit('submit', name)"
        >
            <FormField
                :label="t('identity-user-profile-name')"
                :hint="t('identity-user-profile-name-hint')"
                :error="errors.name"
                required
            >
                <TextInput v-model="name" />
            </FormField>
        </FormPanel>
    </IndexFrame>
</template>
