import { KeyRound, ToggleLeft, ToggleRight } from 'lucide-vue-next';
import type { Component } from 'vue';
import type { IdentityServiceAccountTranslationKey } from '@/domain-components/modules/identity/modules/service_account/generated/translations';

/** What a service account's row asks of the page: each choice of the row's menu calls one of these. */
export interface ServiceAccountRowChoices {
    createToken: (id: string) => void;
    enable: (id: string) => void;
    disable: (id: string) => void;
}

export interface ServiceAccountRowAction {
    label: string;
    icon: Component;
    onSelect: () => void;
}

/** What a row's menu offers: a token for every account, and Enable for a disabled one or Disable for an enabled one. */
export function serviceAccountRowActions(
    account: { id: string; disabled: boolean },
    t: (key: IdentityServiceAccountTranslationKey) => string,
    choose: ServiceAccountRowChoices,
): ServiceAccountRowAction[] {
    return [
        {
            label: t('identity-service-account-service-accounts-make-a-token'),
            icon: KeyRound,
            onSelect: () => choose.createToken(account.id),
        },
        account.disabled
            ? {
                  label: t('identity-service-account-service-accounts-enable'),
                  icon: ToggleRight,
                  onSelect: () => choose.enable(account.id),
              }
            : {
                  label: t('identity-service-account-service-accounts-disable'),
                  icon: ToggleLeft,
                  onSelect: () => choose.disable(account.id),
              },
    ];
}
