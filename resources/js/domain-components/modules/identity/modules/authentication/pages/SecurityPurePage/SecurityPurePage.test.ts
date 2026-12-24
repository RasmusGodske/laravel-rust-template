import userEvent from '@testing-library/user-event';
import { render, screen } from '@testing-library/vue';
import { desktopEnvironment } from '@/domain-components/modules/support/modules/testing/componentEnvironment';
import { describe, expect, it } from 'vitest';
import { SecurityPurePage } from '.';
import {
    securityFixture,
    securityNewTokenFixture,
    securityNoFactorsFixture,
    securityStaleFixture,
} from './SecurityPurePage.fixtures';

describe('SecurityPurePage', () => {
    it('lists sessions and tokens, and cannot revoke the current device or a revoked token', () => {
        render(SecurityPurePage, { props: { ...securityFixture, componentEnvironment: desktopEnvironment() } });
        expect(screen.getByText(/this device/)).toBeTruthy();
        expect(screen.getAllByText('Revoke')).toHaveLength(2);
    });

    it('disconnects a connected app', async () => {
        const { emitted } = render(SecurityPurePage, {
            props: { ...securityFixture, componentEnvironment: desktopEnvironment() },
        });
        await userEvent.click(screen.getByText('Disconnect'));
        expect(emitted().revokeMcpApp).toEqual([['m1']]);
    });

    it('shows a new secret once', () => {
        render(SecurityPurePage, { props: { ...securityNewTokenFixture, componentEnvironment: desktopEnvironment() } });
        expect(screen.getByText('tok_example')).toBeTruthy();
    });

    it('asks to revoke and to make a token', async () => {
        const { emitted } = render(SecurityPurePage, {
            props: { ...securityFixture, componentEnvironment: desktopEnvironment() },
        });
        const [sessionRevoke, tokenRevoke] = screen.getAllByText('Revoke');
        await userEvent.click(sessionRevoke!);
        await userEvent.click(tokenRevoke!);
        await userEvent.type(screen.getByLabelText(/Token name/), 'deploy');
        await userEvent.click(screen.getByText('Make a token'));
        expect(emitted().revokeSession).toEqual([['s2']]);
        expect(emitted().revokeToken).toEqual([['t1']]);
        expect(emitted().createToken).toEqual([['deploy', 30]]);
    });

    it('lists the ways to sign in and the factors, and asks to remove one', async () => {
        const { emitted } = render(SecurityPurePage, {
            props: { ...securityFixture, componentEnvironment: desktopEnvironment() },
        });
        expect(screen.getAllByText('Email link').length).toBeGreaterThan(1);
        expect(screen.getByText(/Martin's iPhone, added/)).toBeTruthy();
        await userEvent.click(screen.getAllByText('Remove')[0]!);
        expect(emitted().retireFactor).toEqual([['f1']]);
    });

    it('renames a passkey', async () => {
        const { emitted } = render(SecurityPurePage, {
            props: { ...securityFixture, componentEnvironment: desktopEnvironment() },
        });
        await userEvent.type(screen.getByLabelText(/^Name/), 'Laptop');
        await userEvent.click(screen.getByText('Rename'));
        expect(emitted().renameFactor).toEqual([['f1', 'Laptop']]);
    });

    it('asks to set up a kind, and to add a passkey', async () => {
        const { emitted } = render(SecurityPurePage, {
            props: { ...securityNoFactorsFixture, componentEnvironment: desktopEnvironment() },
        });
        await userEvent.click(screen.getAllByText('Set up')[0]!);
        await userEvent.click(screen.getByText('Add passkey'));
        await userEvent.type(screen.getByLabelText(/Name this passkey/), 'Phone');
        await userEvent.click(screen.getByText('Create passkey'));
        expect(emitted().beginSetup).toEqual([['authenticator_code']]);
        expect(emitted().addPasskey).toEqual([['Phone']]);
    });

    it('asks to verify first, with the reason, and disables the buttons', async () => {
        const { emitted } = render(SecurityPurePage, {
            props: { ...securityStaleFixture, componentEnvironment: desktopEnvironment() },
        });
        expect(screen.getAllByText("Verify it's you first.").length).toBeGreaterThan(0);
        expect((screen.getAllByText('Remove')[0]!.closest('button') as HTMLButtonElement).disabled).toBe(true);
        await userEvent.click(screen.getAllByText('Use passkey')[0]!);
        await userEvent.type(screen.getByLabelText(/Code \(Authenticator app\)/), '123456');
        await userEvent.click(screen.getByText('Verify'));
        expect(emitted().verifyWithPasskey).toHaveLength(1);
        expect(emitted().verify).toEqual([['authenticator_code', '123456']]);
    });

    it('says what went wrong from the problem the connected twin reports, in the language of the environment', () => {
        const english = render(SecurityPurePage, {
            props: { ...securityFixture, problem: 'verify_first', componentEnvironment: desktopEnvironment() },
        });
        expect(english.container.textContent).toContain("Verify it's you first.");
        const danish = render(SecurityPurePage, {
            props: {
                ...securityFixture,
                problem: 'did_not_work',
                componentEnvironment: desktopEnvironment({ locale: 'da' }),
            },
        });
        expect(danish.container.textContent).not.toContain('That did not work. Try again.');
    });

    it('writes the times of a factor as people read them, not as the server stored them', () => {
        render(SecurityPurePage, { props: { ...securityFixture, componentEnvironment: desktopEnvironment() } });
        expect(screen.queryByText(/2026-01-14/)).toBeNull();
        expect(screen.queryByText(/2026-01-10T/)).toBeNull();
    });
});
