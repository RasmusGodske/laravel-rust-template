<!--
Purpose: Add a provider
Who: an admin adding an OpenID Connect provider.
Job: add one provider that people can sign in with.
Reasons, in order:
  1. Give its address and the client this service has there.
  2. Say what to call its button, and under what short key (never changed after).
  3. Say which claim holds groups and which group makes admins (both optional).
Not here: the providers the deployment sets (they come from its environment), the other providers (the list).
UX decisions: form-placement.large, action-feedback.worked, action-feedback.failed, new-thing-wording.made-now
-->
<script setup lang="ts">
import { Plug } from 'lucide-vue-next';
import { IndexFrame } from '@/stock-components/patterns/IndexFrame';
import type { ComponentEnvironment } from '@/stock-components/lib/componentEnvironment';
import { OidcProviderForm } from '../../components/OidcProviderForm';
import type { IdentityAuthenticationSignInMethodOidcNew } from '../../generated/pages';

import { useTranslate } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/modules/oidc/generated/translations';

const props = defineProps<
    IdentityAuthenticationSignInMethodOidcNew & {
        errors: Partial<
            Record<
                | 'key'
                | 'label'
                | 'issuer'
                | 'client_id'
                | 'client_secret'
                | 'groups_claim'
                | 'admin_group'
                | 'email_domains'
                | 'active',
                string
            >
        >;
        processing: boolean;
        componentEnvironment: ComponentEnvironment;
    }
>();
const t = useTranslate(() => props.componentEnvironment);

const emit = defineEmits<{
    save: [values: Record<string, string | boolean>];
}>();
</script>

<template>
    <IndexFrame
        :title="t('identity-authentication-sign-in-method-oidc-provider-new-title')"
        :description="t('identity-authentication-sign-in-method-oidc-provider-new-description')"
    >
        <template #icon><Plug class="size-5" /></template>
        <OidcProviderForm
            v-if="create_check.refusal === null"
            :errors="errors"
            :processing="processing"
            :component-environment="componentEnvironment"
            @save="(values) => emit('save', values)"
        />
        <p v-else class="text-sm text-muted-foreground">{{ create_check.refusal.message }}</p>
    </IndexFrame>
</template>
