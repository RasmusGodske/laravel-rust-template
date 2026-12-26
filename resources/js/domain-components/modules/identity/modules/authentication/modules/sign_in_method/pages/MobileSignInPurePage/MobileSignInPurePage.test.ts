import { render, screen } from '@testing-library/vue';
import { phoneEnvironment } from '@/domain-components/modules/support/modules/testing/componentEnvironment';
import { describe, expect, it } from 'vitest';
import { MobileSignInPurePage } from '.';
import { fakeParts, mobileSignInFixture, mobileSignInOffFixture } from './MobileSignInPurePage.fixtures';

const show = (props: object) =>
    render(MobileSignInPurePage, {
        props: { parts: fakeParts, componentEnvironment: phoneEnvironment(), ...mobileSignInFixture, ...props },
    });

describe('MobileSignInPurePage', () => {
    it('places the ways that have a part on the phone, under the shared email field', () => {
        show({});
        expect(screen.getByLabelText(/Email/)).toBeTruthy();
        expect(screen.getByTestId('part-first_email')).toBeTruthy();
    });

    it('says so when no way is offered on the phone', () => {
        show(mobileSignInOffFixture);
        expect(screen.queryByLabelText(/Email/)).toBeNull();
        expect(screen.getByText('No way to sign in is offered on the phone right now.')).toBeTruthy();
    });
});
