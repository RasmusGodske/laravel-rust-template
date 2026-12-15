<script setup lang="ts">
import { Button } from '@/stock-components/primitives/Button';
import { PageHeader } from '@/stock-components/patterns/PageHeader';
import type { ComponentEnvironment } from '@/stock-components/lib/componentEnvironment';
import type { IdentityAuthenticationSignInMethodDeviceKeyPhones } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/modules/device_key/generated/pages';

defineProps<IdentityAuthenticationSignInMethodDeviceKeyPhones & { componentEnvironment: ComponentEnvironment }>();

const emit = defineEmits<{ revoke: [id: string] }>();
</script>

<template>
    <section class="flex flex-col gap-6">
        <PageHeader
            title="Your phones"
            description="The phones that can sign you in with Face ID or a fingerprint. Sign one out if it is lost."
        />
        <p v-if="phones.length === 0" class="text-sm text-muted-foreground">
            No phone yet. Sign in on the phone's app and turn on Face ID or fingerprint sign-in.
        </p>
        <ul v-else class="divide-y divide-border rounded-lg border border-border bg-card">
            <li v-for="phone in phones" :key="phone.id" class="flex items-center justify-between gap-4 px-4 py-3">
                <span class="text-sm text-foreground">
                    {{ phone.label }} ({{ phone.platform }}),
                    {{ phone.last_used_at ? `last used ${phone.last_used_at}` : 'never used' }}
                    <span v-if="phone.push_registered" class="text-muted-foreground">, gets notifications</span>
                    <span v-if="phone.revoked" class="text-muted-foreground">, signed out</span>
                </span>
                <Button v-if="!phone.revoked" variant="outline" size="sm" @click="emit('revoke', phone.id)">
                    Sign out
                </Button>
            </li>
        </ul>
    </section>
</template>
