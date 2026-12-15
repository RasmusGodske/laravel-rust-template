<script setup lang="ts">
import { reactive } from 'vue';
import { Button } from '@/stock-components/primitives/Button';
import { Checkbox } from '@/stock-components/primitives/Checkbox';
import { TextInput } from '@/stock-components/primitives/TextInput';
import { FormField } from '@/stock-components/patterns/FormField';
import { PageHeader } from '@/stock-components/patterns/PageHeader';
import type { ComponentEnvironment } from '@/stock-components/lib/componentEnvironment';
import type { IdentityUserUsers } from '@/domain-components/modules/identity/modules/user/generated/pages';

defineProps<IdentityUserUsers & { componentEnvironment: ComponentEnvironment }>();

const emit = defineEmits<{
    invite: [name: string, email: string, makeAdmin: boolean];
    setAdmin: [id: string, makeAdmin: boolean];
    disable: [id: string];
    enable: [id: string];
    erase: [id: string];
    twoFactor: [id: string];
    activity: [id: string];
}>();

const form = reactive({ name: '', email: '', admin: false });
</script>

<template>
    <section class="flex flex-col gap-8">
        <PageHeader
            title="Users"
            description="Disable a user to stop their access at once. Erase one to remove their name and email for good."
        />
        <ul class="divide-y divide-border rounded-lg border border-border bg-card">
            <li
                v-for="user in users"
                :key="user.id"
                class="flex flex-wrap items-center justify-between gap-4 px-4 py-3"
            >
                <div class="min-w-0">
                    <p class="truncate font-medium text-foreground">{{ user.name }}</p>
                    <p class="truncate text-sm text-muted-foreground">
                        {{ user.email }}{{ user.is_admin ? ', admin' : '' }}{{ user.disabled ? ', disabled' : '' }}
                    </p>
                </div>
                <div class="flex gap-2">
                    <Button variant="outline" size="sm" @click="emit('activity', user.id)">Activity</Button>
                    <Button variant="outline" size="sm" @click="emit('twoFactor', user.id)">Two-factor</Button>
                </div>
                <div v-if="!user.erased" class="flex gap-2">
                    <Button variant="outline" size="sm" @click="emit('setAdmin', user.id, !user.is_admin)">
                        {{ user.is_admin ? 'Remove admin' : 'Make admin' }}
                    </Button>
                    <Button v-if="user.disabled" variant="outline" size="sm" @click="emit('enable', user.id)"
                        >Enable</Button
                    >
                    <Button v-else variant="outline" size="sm" @click="emit('disable', user.id)">Disable</Button>
                    <Button variant="destructive" size="sm" @click="emit('erase', user.id)">Erase</Button>
                </div>
            </li>
        </ul>
        <form
            v-if="invite_check.refusal === null"
            class="flex flex-col gap-4"
            @submit.prevent="emit('invite', form.name, form.email, form.admin)"
        >
            <h2 class="text-lg font-semibold text-foreground">Invite a user</h2>
            <FormField label="Name" required>
                <TextInput v-model="form.name" />
            </FormField>
            <FormField label="Email" required>
                <TextInput v-model="form.email" />
            </FormField>
            <FormField label="Admin">
                <Checkbox v-model="form.admin" />
            </FormField>
            <Button type="submit">Invite</Button>
        </form>
    </section>
</template>
