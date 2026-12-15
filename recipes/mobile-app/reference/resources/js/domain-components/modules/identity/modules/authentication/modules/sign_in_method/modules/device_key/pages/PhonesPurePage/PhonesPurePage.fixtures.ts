import type { IdentityAuthenticationSignInMethodDeviceKeyPhones } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/modules/device_key/generated/pages';

export const phonesFixture: IdentityAuthenticationSignInMethodDeviceKeyPhones = {
    breadcrumbs: [{ label: 'Your phones', href: null }],
    phones: [
        {
            id: 'p1',
            label: "Ada's phone",
            platform: 'android',
            expires_at: '2027-12-15 10:00:00',
            revoked: false,
            last_used_at: '2026-12-15 09:00:00',
            push_registered: true,
        },
        {
            id: 'p2',
            label: 'Old phone',
            platform: 'ios',
            expires_at: '2027-01-01 10:00:00',
            revoked: true,
            last_used_at: null,
            push_registered: false,
        },
    ],
};

export const noPhonesFixture: IdentityAuthenticationSignInMethodDeviceKeyPhones = {
    ...phonesFixture,
    phones: [],
};
