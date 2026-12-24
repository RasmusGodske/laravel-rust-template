import type { IdentityAuthenticationSignInSettingShow } from '../../generated/pages';

type Setting = IdentityAuthenticationSignInSettingShow['settings'][number];

const row = (key: string, value: string, source: Setting['source'], environment_name: string): Setting => ({
    key,
    value,
    source,
    environment_name,
});

export const signInSettingShowFixture: IdentityAuthenticationSignInSettingShow = {
    breadcrumbs: [
        { label: 'Settings', href: '/app/settings' },
        { label: 'Sign-in', href: null },
    ],
    settings: [
        row('methods', 'password,magic_link', 'default', 'AUTH_METHODS'),
        row('sign_up', 'invite_only', 'default', 'AUTH_SIGN_UP'),
    ],
    methods: [
        {
            key: 'password',
            label: 'Password',
            page: null,
            ticked: true,
            on: false,
            description_when_on: null,
            description_when_off: null,
        },
        {
            key: 'magic_link',
            label: 'Magic link by email',
            page: null,
            ticked: true,
            on: false,
            description_when_on: null,
            description_when_off: null,
        },
        {
            key: 'oidc',
            label: 'OpenID Connect',
            page: { label: 'OpenID Connect providers', href: '/app/settings/sign-in/oidc' },
            ticked: false,
            on: false,
            description_when_on: 'On: at least one provider is active. Its settings are on this page.',
            description_when_off: 'Off: no provider is active. Add one, or switch one on, to turn it on.',
        },
        {
            key: 'passkey',
            label: 'Passkey',
            page: null,
            ticked: true,
            on: false,
            description_when_on: null,
            description_when_off: null,
        },
    ],
    update_check: { refusal: null },
};

/** The deployment sets the methods (none ticked): they are greyed, and OpenID Connect is on by an active provider. */
export const signInSettingShowByDeploymentFixture: IdentityAuthenticationSignInSettingShow = {
    ...signInSettingShowFixture,
    methods: signInSettingShowFixture.methods.map((method) =>
        method.key === 'oidc' ? { ...method, on: true } : method,
    ),
    settings: [
        row('methods', 'none', 'deployment', 'AUTH_METHODS'),
        row('sign_up', 'invite_only', 'saved', 'AUTH_SIGN_UP'),
    ],
};

export const signInSettingShowRefusedFixture: IdentityAuthenticationSignInSettingShow = {
    ...signInSettingShowFixture,
    update_check: {
        refusal: {
            reason_key: 'sign_in_setting.not_admin',
            message: 'Only an admin can see or change how people sign in.',
        },
    },
};
