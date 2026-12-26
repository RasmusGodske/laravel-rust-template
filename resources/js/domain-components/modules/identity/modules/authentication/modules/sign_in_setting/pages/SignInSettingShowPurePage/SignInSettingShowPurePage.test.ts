import userEvent from '@testing-library/user-event';
import { render, screen } from '@testing-library/vue';
import { desktopEnvironment } from '@/domain-components/modules/support/modules/testing/componentEnvironment';
import { describe, expect, it } from 'vitest';
import { SignInSettingShowPurePage } from '.';
import {
    signInSettingShowByDeploymentFixture,
    signInSettingShowFixture,
    signInSettingShowMailNotSentFixture,
    signInSettingShowRefusedFixture,
} from './SignInSettingShowPurePage.fixtures';

const show = (fixture = signInSettingShowFixture, extra = {}) =>
    render(SignInSettingShowPurePage, {
        props: { ...fixture, errors: {}, processing: false, componentEnvironment: desktopEnvironment(), ...extra },
    });

describe('SignInSettingShowPurePage', () => {
    it('shows the methods and how people get an account, with the page named once and no back button', () => {
        show();
        expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Sign-in');
        expect(screen.getByLabelText('Password')).toBeTruthy();
        expect(screen.getByText('How people get an account')).toBeTruthy();
        expect(screen.queryByRole('button', { name: /back/i })).toBeNull();
    });

    it('shows OpenID Connect as on or off by its providers, not as a box to tick', () => {
        const { unmount } = show();
        expect(screen.queryByLabelText('OpenID Connect')).toBeNull();
        expect(screen.getByRole('link', { name: /OpenID Connect providers/ }).getAttribute('href')).toBe(
            '/app/settings/sign-in/oidc',
        );
        expect(screen.getByText(/^Off: no provider is active/)).toBeTruthy();
        unmount();
        show(signInSettingShowByDeploymentFixture);
        expect(screen.getByText(/^On: at least one provider is active/)).toBeTruthy();
    });

    it('saves what an admin changed, and only what the deployment leaves open', async () => {
        const { emitted } = show(signInSettingShowByDeploymentFixture);
        await userEvent.click(screen.getByRole('button', { name: 'Save' }));
        const sent = (emitted().save as unknown[][])[0][0] as Record<string, string>;
        expect(sent.sign_up).toBe('invite_only');
        // Set by the deployment: not offered, so not sent.
        expect(sent).not.toHaveProperty('methods');
    });

    it('sends the methods that are ticked, and `none` (never an empty value) when the last one is unticked', async () => {
        const { emitted } = show();
        // Password and magic link are on, passkey is off: tick it, and the three are sent.
        await userEvent.click(screen.getByLabelText('Passkey'));
        await userEvent.click(screen.getByRole('button', { name: 'Save' }));
        const sentFirst = (emitted().save as unknown[][])[0][0] as Record<string, string>;
        expect(sentFirst.methods.split(',').sort()).toEqual(['magic_link', 'passkey', 'password']);
        // Untick every one: `none` is sent, not an empty value that would be taken for nothing sent.
        for (const name of ['Password', 'Magic link by email', 'Passkey']) {
            await userEvent.click(screen.getByLabelText(name));
        }
        await userEvent.click(screen.getByRole('button', { name: 'Save' }));
        const sentLast = (emitted().save as unknown[][])[1][0] as Record<string, string>;
        expect(sentLast.methods).toBe('none');
    });

    it('greys what the deployment sets and says which variable sets it', () => {
        show(signInSettingShowByDeploymentFixture);
        expect((screen.getByLabelText('Password') as HTMLInputElement).disabled).toBe(true);
        expect(screen.getByText('Set by the deployment (AUTH_METHODS)')).toBeTruthy();
    });

    it('shows what the server said was wrong, and says why when it is not allowed', () => {
        const { unmount } = show(signInSettingShowFixture, {
            errors: { methods: 'Switch on a method, or have an active OpenID Connect provider.' },
        });
        expect(screen.getByText('Switch on a method, or have an active OpenID Connect provider.')).toBeTruthy();
        unmount();
        show(signInSettingShowRefusedFixture);
        expect(screen.getByText('Only an admin can see or change how people sign in.')).toBeTruthy();
        expect(screen.queryByRole('button', { name: 'Save' })).toBeNull();
    });

    it('says that a method is on but not shown, and why', () => {
        show(signInSettingShowMailNotSentFixture);
        expect(screen.getByTestId('not-shown-magic_link').textContent).toContain('MAIL_MAILER is log');
        expect(screen.queryByTestId('not-shown-password')).toBeNull();
    });
});
