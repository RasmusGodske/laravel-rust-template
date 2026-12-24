<!--
Purpose: One OpenID Connect provider
Who: an admin looking at one provider.
Job: see how this provider is set up, and change or remove it.
Reasons, in order:
  1. Change its address, client, groups claim or admin group (not its key).
  2. See that the deployment sets it, when it does: then nothing here can be changed.
  3. Remove it (an added provider only).
Not here: the other providers (the list), the people who signed in through it (Users).
-->
<script setup lang="ts">
import { Plug, Trash2 } from 'lucide-vue-next';
import { ref } from 'vue';
import { Banner } from '@/stock-components/primitives/Banner';
import { Button } from '@/stock-components/primitives/Button';
import { IndexFrame } from '@/stock-components/patterns/IndexFrame';
import type { ComponentEnvironment } from '@/stock-components/lib/componentEnvironment';
import { OidcProviderForm } from '../../components/OidcProviderForm';
import type { IdentityAuthenticationSignInMethodOidcShow } from '../../generated/pages';

import { useTranslate } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/modules/oidc/generated/translations';

const props = defineProps<
    IdentityAuthenticationSignInMethodOidcShow & {
        errors: Partial<
            Record<'key' | 'label' | 'issuer' | 'client_id' | 'client_secret' | 'groups_claim' | 'admin_group', string>
        >;
        processing: boolean;
        componentEnvironment: ComponentEnvironment;
    }
>();
const t = useTranslate(() => props.componentEnvironment);

const emit = defineEmits<{
    save: [values: Record<string, string | boolean>];
    remove: [];
}>();

/** Removing asks once more, in the page: the consequences are named, and nothing is removed until the second press. */
const confirming = ref(false);
</script>

<template>
    <IndexFrame
        :title="provider.label"
        :description="t('identity-authentication-sign-in-method-oidc-provider-show-description', { key: provider.key })"
    >
        <template #icon><Plug class="size-5" /></template>
        <template v-if="delete_check.refusal === null && provider.source === 'saved'" #actions>
            <Button v-if="!confirming" variant="destructive" @click="confirming = true"
                ><Trash2 class="size-4" />{{ t('identity-authentication-sign-in-method-oidc-provider-remove') }}</Button
            >
        </template>
        <Banner v-if="confirming" intent="warning">
            <p>{{ t('identity-authentication-sign-in-method-oidc-provider-remove-consequences') }}</p>
            <div class="mt-3 flex gap-2">
                <Button variant="destructive" :loading="processing" @click="emit('remove')"
                    ><Trash2 class="size-4" />{{
                        t('identity-authentication-sign-in-method-oidc-provider-remove-confirm')
                    }}</Button
                >
                <Button variant="outline" @click="confirming = false">{{
                    t('identity-authentication-sign-in-method-oidc-provider-remove-keep')
                }}</Button>
            </div>
        </Banner>
        <Banner v-if="provider.source === 'deployment'" intent="info">{{
            t('identity-authentication-sign-in-method-oidc-provider-set-by-the-deployment')
        }}</Banner>
        <p v-if="update_check.refusal !== null" class="text-sm text-muted-foreground">
            {{ update_check.refusal.message }}
        </p>
        <OidcProviderForm
            v-else
            :provider="provider"
            :readonly="provider.source === 'deployment'"
            :errors="errors"
            :processing="processing"
            :component-environment="componentEnvironment"
            @save="(values) => emit('save', values)"
        />
    </IndexFrame>
</template>
