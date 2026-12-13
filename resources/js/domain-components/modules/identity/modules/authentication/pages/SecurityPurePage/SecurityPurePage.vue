<script setup lang="ts">
import { reactive } from 'vue';
import { Banner } from '@/stock-components/primitives/Banner';
import { Button } from '@/stock-components/primitives/Button';
import { TextInput } from '@/stock-components/primitives/TextInput';
import { FormField } from '@/stock-components/patterns/FormField';
import { PageHeader } from '@/stock-components/patterns/PageHeader';
import type { ComponentEnvironment } from '@/stock-components/lib/componentEnvironment';
import type { IdentityAuthenticationSecurity } from '@/domain-components/modules/identity/modules/authentication/generated/pages';

defineProps<IdentityAuthenticationSecurity & { componentEnvironment: ComponentEnvironment }>();

const emit = defineEmits<{
    revokeSession: [id: string];
    createToken: [name: string, expiresInDays: number];
    revokeToken: [id: string];
    revokeMcpApp: [id: string];
}>();

const form = reactive({ name: '', days: '30' });
</script>

<template>
    <section class="flex flex-col gap-8">
        <PageHeader title="Security" description="Where you are signed in, and the tokens that act as you." />
        <div class="flex flex-col gap-3">
            <h2 class="text-lg font-semibold text-foreground">Signed in on</h2>
            <ul class="divide-y divide-border rounded-lg border border-border bg-card">
                <li
                    v-for="session in sessions"
                    :key="session.id"
                    class="flex items-center justify-between gap-4 px-4 py-3"
                >
                    <span class="text-sm text-foreground">
                        {{ session.method }}, last seen {{ session.last_seen_at }}
                        <span v-if="session.current" class="text-muted-foreground">(this device)</span>
                    </span>
                    <Button
                        v-if="!session.current"
                        variant="outline"
                        size="sm"
                        @click="emit('revokeSession', session.id)"
                        >Revoke</Button
                    >
                </li>
            </ul>
        </div>
        <div class="flex flex-col gap-3">
            <h2 class="text-lg font-semibold text-foreground">Connected apps</h2>
            <ul class="divide-y divide-border rounded-lg border border-border bg-card">
                <li v-for="app in mcp_apps" :key="app.id" class="flex items-center justify-between gap-4 px-4 py-3">
                    <span class="text-sm text-foreground"
                        >{{ app.name }}, connected {{ app.connected_at }}{{ app.revoked ? ' (revoked)' : '' }}</span
                    >
                    <Button v-if="!app.revoked" variant="outline" size="sm" @click="emit('revokeMcpApp', app.id)"
                        >Disconnect</Button
                    >
                </li>
            </ul>
        </div>
        <div class="flex flex-col gap-3">
            <h2 class="text-lg font-semibold text-foreground">API tokens</h2>
            <Banner v-if="new_secret" intent="success">
                Copy this token now, it is shown once: <code>{{ new_secret }}</code>
            </Banner>
            <ul class="divide-y divide-border rounded-lg border border-border bg-card">
                <li v-for="token in tokens" :key="token.id" class="flex items-center justify-between gap-4 px-4 py-3">
                    <span class="text-sm text-foreground"
                        >{{ token.name }}, expires {{ token.expires_at }}{{ token.revoked ? ' (revoked)' : '' }}</span
                    >
                    <Button v-if="!token.revoked" variant="outline" size="sm" @click="emit('revokeToken', token.id)"
                        >Revoke</Button
                    >
                </li>
            </ul>
            <form class="flex items-end gap-2" @submit.prevent="emit('createToken', form.name, Number(form.days))">
                <FormField label="Token name" required>
                    <TextInput v-model="form.name" />
                </FormField>
                <FormField label="Days it lasts" required>
                    <TextInput v-model="form.days" />
                </FormField>
                <Button type="submit">Make a token</Button>
            </form>
        </div>
    </section>
</template>
