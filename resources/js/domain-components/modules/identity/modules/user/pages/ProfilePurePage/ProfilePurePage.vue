<script setup lang="ts">
import { ref } from 'vue';
import { Button } from '@/stock-components/primitives/Button';
import { TextInput } from '@/stock-components/primitives/TextInput';
import { FormField } from '@/stock-components/patterns/FormField';
import { PageHeader } from '@/stock-components/patterns/PageHeader';
import type { ComponentEnvironment } from '@/stock-components/lib/componentEnvironment';
import type { IdentityUserProfile } from '@/domain-components/modules/identity/modules/user/generated/pages';

const props = defineProps<IdentityUserProfile & { componentEnvironment: ComponentEnvironment }>();

const emit = defineEmits<{ submit: [name: string] }>();
const name = ref(props.name);
</script>

<template>
    <section class="flex max-w-xl flex-col gap-6">
        <PageHeader title="Personal settings" :description="email" />
        <form class="flex flex-col gap-4" @submit.prevent="emit('submit', name)">
            <FormField label="Name" required>
                <TextInput v-model="name" />
            </FormField>
            <Button type="submit">Save</Button>
        </form>
    </section>
</template>
