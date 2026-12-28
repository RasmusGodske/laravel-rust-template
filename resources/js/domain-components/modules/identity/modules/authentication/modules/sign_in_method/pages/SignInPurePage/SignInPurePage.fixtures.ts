import { defineComponent, h } from 'vue';
import type { IdentityAuthenticationSignInMethodSignIn } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/generated/pages';
import type { SignInParts } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/lib/signInPart';

/** A part that says its own key and what it was given: the page's tests hold no method, so deleting a method's folder cannot break them. */
function fakePart(key: string, text: string) {
    return {
        key,
        component: defineComponent({
            props: { data: { type: null, default: null }, email: { type: String, default: '' }, primary: Boolean },
            setup: (props) => () =>
                h('div', { 'data-testid': `part-${key}`, 'data-primary': String(props.primary) }, [
                    `${text} for ${props.email}`,
                    h('input', { 'data-testid': 'fake-field', 'aria-label': key }),
                ]),
        }),
        parse: (data: unknown) => data,
    };
}

export const fakeParts: SignInParts = {
    first_press: fakePart('first_press', 'One press'),
    second_press: fakePart('second_press', 'Another press'),
    first_email: fakePart('first_email', 'Main way'),
    second_email: fakePart('second_email', 'Quiet way'),
};

const way = (key: string, group: 'one_press' | 'email', order: number) => ({
    key,
    group,
    order,
    data: {},
    fills_email_field: false,
});

/** Every kind of way, and no step asking the address first. */
export const signInFixture: IdentityAuthenticationSignInMethodSignIn = {
    breadcrumbs: [{ label: 'Sign in', href: null }],
    ways: [
        way('first_press', 'one_press', 1),
        way('second_press', 'one_press', 2),
        way('first_email', 'email', 3),
        way('second_email', 'email', 4),
    ],
    email_first: false,
    email: null,
    email_hint: '',
    nothing_works_message: null,
    sign_up_check: { refusal: { reason_key: 'sign_in_method.sign_up_closed', message: 'Sign-up is closed.' } },
};

/** Only the ways that take an email. */
export const signInEmailOnlyFixture: IdentityAuthenticationSignInMethodSignIn = {
    ...signInFixture,
    ways: [way('first_email', 'email', 3), way('second_email', 'email', 4)],
};

/** Only a way of one press. */
export const signInOnePressOnlyFixture: IdentityAuthenticationSignInMethodSignIn = {
    ...signInFixture,
    ways: [way('first_press', 'one_press', 1)],
};

/** The address is asked first: step one. */
export const signInStepOneFixture: IdentityAuthenticationSignInMethodSignIn = { ...signInFixture, email_first: true };

/** The address is asked first: step two, with the address typed on step one. */
export const signInStepTwoFixture: IdentityAuthenticationSignInMethodSignIn = {
    ...signInFixture,
    email_first: true,
    email: 'ada@example.com',
};

/** No way is on and works. */
export const signInNothingWorksFixture: IdentityAuthenticationSignInMethodSignIn = {
    ...signInFixture,
    ways: [],
    nothing_works_message: 'Nobody can sign in right now. Ask the person who runs this service.',
};
