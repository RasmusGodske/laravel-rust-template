import { defineComponent, h, inject } from 'vue';
import type { IdentityAuthenticationSignInMethodSignUp } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/generated/pages';
import { signUpFormKey } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/lib/signInPart';
import type { SignInParts } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/lib/signInPart';

/** A part with one secret field, filled in the shared form under its own key: the page's tests hold no method. */
export const fakeSignUpParts: SignInParts = {
    a_secret: {
        key: 'a_secret',
        component: defineComponent({
            props: { data: { type: null, default: null } },
            setup() {
                const form = inject(signUpFormKey, { fields: {} as Record<string, string> });
                return () =>
                    h('input', {
                        'aria-label': 'A secret',
                        type: 'password',
                        value: form.fields.a_secret ?? '',
                        onInput: (event: Event) => (form.fields.a_secret = (event.target as HTMLInputElement).value),
                    });
            },
        }),
        parse: (data: unknown) => data,
    },
};

export const signUpFixture: IdentityAuthenticationSignInMethodSignUp = {
    breadcrumbs: [{ label: 'Sign up', href: null }],
    ways: [{ key: 'a_secret', group: 'email', order: 1, data: {}, fills_email_field: false }],
};
export const signUpWithoutWaysFixture: IdentityAuthenticationSignInMethodSignUp = { ...signUpFixture, ways: [] };
