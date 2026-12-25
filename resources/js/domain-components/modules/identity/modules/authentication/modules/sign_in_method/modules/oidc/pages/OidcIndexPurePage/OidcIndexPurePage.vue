<!--
Purpose: OpenID Connect providers
Who: an admin who sets up how people sign in with a provider.
Job: see the providers people can sign in with, and add one.
Reasons, in order:
  1. See which providers there are and where each comes from (the deployment's are greyed).
  2. Add a provider.
  3. Open a provider to change it or remove it; choose whether the sign-in page goes straight to the provider.
Not here: a provider's own fields (its own page), which methods are on (Sign-in).
UX decisions: collection-display.can-grow, row-actions-display.one, empty-display.made-elsewhere, page-actions-placement.main, new-thing-wording.already-exists, unavailable-display.never-allowed, form-placement.large, action-feedback.worked, action-feedback.failed, column-sorting.slow-or-unused
-->
<script setup lang="ts">
import { Inbox, Plug, Plus } from 'lucide-vue-next';
import { computed } from 'vue';
import { Badge } from '@/stock-components/primitives/Badge';
import { ListRow } from '@/stock-components/primitives/ListRow';
import { Switch } from '@/stock-components/primitives/Switch';
import { DataTable, type DataTableColumn } from '@/stock-components/patterns/DataTable';
import { EmptyState } from '@/stock-components/patterns/EmptyState';
import { IndexFrame } from '@/stock-components/patterns/IndexFrame';
import { LinkButton } from '@/stock-components/patterns/LinkButton';
import { TablePanel, TablePanelFooter } from '@/stock-components/patterns/TablePanel';
import type { ComponentEnvironment } from '@/stock-components/lib/componentEnvironment';
import type { IdentityAuthenticationSignInMethodOidcIndex } from '../../generated/pages';

import { useTranslate } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/modules/oidc/generated/translations';

type Row = IdentityAuthenticationSignInMethodOidcIndex['providers'][number];

const props = withDefaults(
    defineProps<
        IdentityAuthenticationSignInMethodOidcIndex & {
            /** What the server refused, by field: shown beside the switch it concerns (`action-feedback.failed`). */
            errors?: Partial<Record<'go_straight', string>>;
            componentEnvironment: ComponentEnvironment;
        }
    >(),
    { errors: () => ({}) },
);
const t = useTranslate(() => props.componentEnvironment);

const emit = defineEmits<{
    goStraight: [on: boolean];
}>();

const columns = computed<DataTableColumn<Row>[]>(() => [
    { key: 'label', label: t('identity-authentication-sign-in-method-oidc-providers-name') },
    { key: 'key', label: t('identity-authentication-sign-in-method-oidc-providers-key') },
    { key: 'issuer', label: t('identity-authentication-sign-in-method-oidc-providers-issuer') },
    { key: 'active', label: t('identity-authentication-sign-in-method-oidc-providers-active') },
    { key: 'source', label: t('identity-authentication-sign-in-method-oidc-providers-source') },
    { key: 'open', label: '', width: '96px' },
]);

const sourceText = (row: Row): string =>
    row.source === 'deployment'
        ? t('identity-authentication-sign-in-method-oidc-providers-set-by-the-deployment-short')
        : row.overridden
          ? t('identity-authentication-sign-in-method-oidc-providers-overridden')
          : t('identity-authentication-sign-in-method-oidc-providers-added');
const sourceIntent = (row: Row) => (row.source === 'deployment' ? 'neutral' : row.overridden ? 'warning' : 'success');

/** A narrow screen (a phone) gets rows, not a table (`collection-display.can-grow@phone`). */
const onPhone = computed(() => props.componentEnvironment.width < 640);

const goStraightByDeployment = computed(() => props.go_straight.source === 'deployment');
</script>

<template>
    <IndexFrame
        :title="t('identity-authentication-sign-in-method-oidc-providers-title')"
        :description="t('identity-authentication-sign-in-method-oidc-providers-description')"
    >
        <template #icon><Plug class="size-5" /></template>
        <template v-if="create_check.refusal === null" #actions>
            <LinkButton :href="create_path"
                ><Plus class="size-4" />{{ t('identity-authentication-sign-in-method-oidc-providers-add') }}</LinkButton
            >
        </template>

        <TablePanel v-if="providers.length === 0" ux-decision="collection-display.can-grow">
            <EmptyState
                ux-decision="empty-display.made-elsewhere"
                :icon="Inbox"
                :title="t('identity-authentication-sign-in-method-oidc-providers-empty-title')"
                :description="t('identity-authentication-sign-in-method-oidc-providers-empty-description')"
            >
                <LinkButton v-if="create_check.refusal === null" :href="create_path"
                    ><Plus class="size-4" />{{
                        t('identity-authentication-sign-in-method-oidc-providers-add')
                    }}</LinkButton
                >
            </EmptyState>
        </TablePanel>
        <TablePanel v-else ux-decision="collection-display.can-grow">
            <ul v-if="onPhone" class="divide-y divide-border" data-testid="provider-rows">
                <ListRow v-for="row in providers" :key="row.key" :title="row.label" :subtitle="row.issuer">
                    <template #trailing
                        ><Badge dot :intent="row.in_use ? 'success' : 'neutral'">{{
                            row.in_use
                                ? t('identity-authentication-sign-in-method-oidc-providers-is-active')
                                : t('identity-authentication-sign-in-method-oidc-providers-is-not-active')
                        }}</Badge></template
                    >
                    <template #actions>
                        <LinkButton
                            :href="row.open_path"
                            variant="outline"
                            size="sm"
                            data-ux-decision="row-actions-display.one"
                            >{{ t('identity-authentication-sign-in-method-oidc-providers-open') }}</LinkButton
                        >
                    </template>
                </ListRow>
            </ul>
            <DataTable v-else :rows="providers" :columns="columns" row-key="key">
                <template #cell-label="{ row }">
                    <LinkButton
                        :href="row.open_path"
                        variant="link"
                        class="h-auto p-0 font-medium"
                        :class="row.source === 'deployment' ? 'opacity-70' : ''"
                        >{{ row.label }}</LinkButton
                    >
                </template>
                <template #cell-active="{ row }">
                    <Badge dot :intent="row.in_use ? 'success' : 'neutral'">{{
                        row.in_use
                            ? t('identity-authentication-sign-in-method-oidc-providers-is-active')
                            : t('identity-authentication-sign-in-method-oidc-providers-is-not-active')
                    }}</Badge>
                </template>
                <template #cell-source="{ row }">
                    <Badge dot :intent="sourceIntent(row)">{{ sourceText(row) }}</Badge>
                </template>
                <!-- A row can only be opened: one button that says so (`row-actions-display.one`). -->
                <template #cell-open="{ row }">
                    <div class="flex justify-end">
                        <LinkButton
                            :href="row.open_path"
                            variant="outline"
                            size="sm"
                            data-ux-decision="row-actions-display.one"
                            >{{ t('identity-authentication-sign-in-method-oidc-providers-open') }}</LinkButton
                        >
                    </div>
                </template>
            </DataTable>
            <template #footer>
                <TablePanelFooter
                    :count="providers.length"
                    :count-label="
                        t('identity-authentication-sign-in-method-oidc-providers-count-label', {
                            count: providers.length,
                        })
                    "
                />
            </template>
        </TablePanel>

        <section
            v-if="update_check.refusal === null"
            class="flex max-w-2xl items-start gap-4 rounded-lg border border-border bg-card p-6"
        >
            <Switch
                :model-value="go_straight.value === 'true'"
                :disabled="goStraightByDeployment"
                @update:model-value="(on: boolean) => emit('goStraight', on)"
            />
            <div>
                <h2 class="text-base font-semibold">
                    {{ t('identity-authentication-sign-in-method-oidc-go-straight-label') }}
                </h2>
                <p class="text-sm text-muted-foreground">
                    {{
                        goStraightByDeployment
                            ? t('identity-authentication-sign-in-method-oidc-go-straight-by-the-deployment', {
                                  name: go_straight.environment_name,
                              })
                            : t('identity-authentication-sign-in-method-oidc-go-straight-description')
                    }}
                </p>
                <p v-if="errors.go_straight" role="alert" class="mt-1 text-sm text-destructive">
                    {{ errors.go_straight }}
                </p>
            </div>
        </section>
    </IndexFrame>
</template>
