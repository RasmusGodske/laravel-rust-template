import { Activity, ShieldCheck, ShieldOff, ShieldPlus, ToggleLeft, ToggleRight, Trash2 } from 'lucide-vue-next';
import type { Component } from 'vue';
import type { IdentityUserTranslationKey } from '@/domain-components/modules/identity/modules/user/generated/translations';
import type { IdentityUserUsers } from '@/domain-components/modules/identity/modules/user/generated/pages';

type UserListRow = IdentityUserUsers['users'][number];

/** What a user's row asks of the page: each choice of the row's menu calls one of these. */
export interface UserRowChoices {
    activity: (id: string) => void;
    twoFactor: (id: string) => void;
    setAdmin: (id: string, makeAdmin: boolean) => void;
    disable: (id: string) => void;
    enable: (id: string) => void;
    erase: (id: string) => void;
}

export interface UserRowAction {
    label: string;
    icon: Component;
    intent?: 'destructive';
    onSelect: () => void;
}

/** What a row's menu offers: Activity and Two-factor for everyone; for a user who is not erased also the admin toggle, Enable or Disable, and Erase. */
export function userRowActions(
    user: UserListRow,
    t: (key: IdentityUserTranslationKey) => string,
    choose: UserRowChoices,
): UserRowAction[] {
    return [
        { label: t('identity-user-users-activity'), icon: Activity, onSelect: () => choose.activity(user.id) },
        { label: t('identity-user-users-two-factor'), icon: ShieldCheck, onSelect: () => choose.twoFactor(user.id) },
        ...(user.erased
            ? []
            : [
                  {
                      label: user.is_admin
                          ? t('identity-user-users-remove-admin')
                          : t('identity-user-users-make-admin'),
                      icon: user.is_admin ? ShieldOff : ShieldPlus,
                      onSelect: () => choose.setAdmin(user.id, !user.is_admin),
                  },
                  user.disabled
                      ? {
                            label: t('identity-user-users-enable'),
                            icon: ToggleRight,
                            onSelect: () => choose.enable(user.id),
                        }
                      : {
                            label: t('identity-user-users-disable'),
                            icon: ToggleLeft,
                            onSelect: () => choose.disable(user.id),
                        },
                  {
                      label: t('identity-user-users-erase'),
                      icon: Trash2,
                      intent: 'destructive' as const,
                      onSelect: () => choose.erase(user.id),
                  },
              ]),
    ];
}
