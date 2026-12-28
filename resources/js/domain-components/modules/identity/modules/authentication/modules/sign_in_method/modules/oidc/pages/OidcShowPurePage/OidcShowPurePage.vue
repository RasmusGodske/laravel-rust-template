<!--
Purpose: One OpenID Connect provider
Who: an admin looking at one provider.
Job: see how this provider is set up, and change or remove it.
Reasons, in order:
  1. Change its address, client, groups claim or admin group (not its key).
  2. See that the deployment sets it, when it does: then nothing here can be changed.
  3. Remove it (an added provider only).
Not here: the other providers (the list), the people who signed in through it (Users).
Modal: asks once more before the provider is removed, and names what stops working with it.
UX decisions: form-placement.large, action-feedback.worked, action-feedback.failed, action-confirmation.reaches-further, page-actions-placement.rest, unavailable-display.never-allowed
-->
<script setup lang="ts">
import { Plug, Trash2 } from 'lucide-vue-next';
import { ref } from 'vue';
import { Banner } from '@/stock-components/primitives/Banner';
import { ActionMenu } from '@/stock-components/primitives/DropdownMenu';
import { ConfirmDialog } from '@/stock-components/patterns/ConfirmDialog';
import { IndexFrame } from '@/stock-components/patterns/IndexFrame';
import type { ComponentEnvironment } from '@/stock-components/lib/componentEnvironment';
import { OidcProviderForm } from '../../components/OidcProviderForm';
import type { IdentityAuthenticationSignInMethodOidcShow } from '../../generated/pages';

import { useTranslate } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/modules/oidc/generated/translations';

const props = defineProps<
    IdentityAuthenticationSignInMethodOidcShow & {
        errors: Partial<
            Record<
                | 'key'
                | 'label'
                | 'issuer'
                | 'client_id'
                | 'client_secret'
                | 'groups_claim'
                | 'admin_group'
                | 'email_domains',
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
    remove: [];
}>();

/** Removing asks once more, in a dialog: the consequences are named, and nothing is removed until the second press. */
const confirming = ref(false);
</script>

<template>
    <IndexFrame
        :title="provider.label"
        :description="t('identity-authentication-sign-in-method-oidc-provider-show-description', { key: provider.key })"
    >
        <template #icon><Plug class="size-5" /></template>
        <template v-if="delete_check.refusal === null && provider.source === 'saved'" #actions>
            <!-- Everything that destroys is in the actions menu (`page-actions-placement.rest`), never a button of its own. -->
            <ActionMenu
                ux-decision="page-actions-placement.rest"
                :component-environment="componentEnvironment"
                :label="t('identity-authentication-sign-in-method-oidc-provider-actions')"
                :items="[
                    {
                        label: t('identity-authentication-sign-in-method-oidc-provider-remove'),
                        icon: Trash2,
                        intent: 'destructive',
                        onSelect: () => (confirming = true),
                    },
                ]"
            />
        </template>
        <ConfirmDialog
            v-model:open="confirming"
            ux-decision="action-confirmation.reaches-further"
            destructive
            :component-environment="componentEnvironment"
            :title="t('identity-authentication-sign-in-method-oidc-provider-remove-title', { name: provider.label })"
            :description="t('identity-authentication-sign-in-method-oidc-provider-remove-consequences')"
            :confirm-label="t('identity-authentication-sign-in-method-oidc-provider-remove-confirm')"
            :cancel-label="t('identity-authentication-sign-in-method-oidc-provider-remove-keep')"
            @confirm="emit('remove')"
        />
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
