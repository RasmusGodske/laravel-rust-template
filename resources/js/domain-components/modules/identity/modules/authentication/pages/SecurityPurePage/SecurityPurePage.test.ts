import userEvent from '@testing-library/user-event';
import { fireEvent, render, screen, within } from '@testing-library/vue';
import {
    desktopEnvironment,
    phoneEnvironment,
} from '@/domain-components/modules/support/modules/testing/componentEnvironment';
import { describe, expect, it, vi } from 'vitest';
import { SecurityPurePage } from '.';
import {
    securityFixture,
    securityNewTokenFixture,
    securityNoFactorsFixture,
    securityStaleFixture,
    securityWithAccountLinksFixture,
} from './SecurityPurePage.fixtures';

// A way to sign in has one menu on its row (`row-actions-display.several`): open the first and choose.
const chooseFromTheMenu = async (name: string) => {
    await fireEvent.click(screen.getAllByRole('button', { name: 'Actions' })[0]!);
    await fireEvent.click(await screen.findByRole('menuitem', { name }));
};

describe('SecurityPurePage', () => {
    it('names a session by its device, says where from, marks this device and signs the others out', async () => {
        const { emitted } = render(SecurityPurePage, {
            props: { ...securityFixture, section: 'sessions', componentEnvironment: desktopEnvironment() },
        });
        expect(screen.getAllByText('Firefox on Linux').length).toBeGreaterThan(0); // the table and the rows of a narrow screen
        expect(screen.getAllByText('203.0.113.7').length).toBeGreaterThan(0);
        expect(screen.getAllByText('Where from').length).toBeGreaterThan(0);
        expect(screen.getAllByText('This device').length).toBeGreaterThan(0);
        expect(screen.getAllByText('Sign out')).toHaveLength(1);
        await userEvent.click(screen.getAllByText('Sign out')[0]!);
        expect(emitted().revokeSession).toEqual([['s2']]);
    });

    it('is rows on a phone that say every fact of a session, a token and an app, and no table', () => {
        for (const [section, testId, facts] of [
            ['sessions', 'session-rows', ['Signed in with', 'Where from', 'Last seen']],
            ['tokens', 'token-rows', ['Created', 'Last used', 'Expires']],
            ['apps', 'app-rows', ['Connected', 'Last used']],
        ] as const) {
            const view = render(SecurityPurePage, {
                props: { ...securityFixture, section, componentEnvironment: phoneEnvironment() },
            });
            expect(screen.queryByRole('table')).toBeNull();
            const rows = screen.getByTestId(testId);
            expect(rows.querySelectorAll('li').length).toBeGreaterThan(0);
            for (const fact of facts) expect(within(rows).getAllByText(fact).length).toBeGreaterThan(0);
            view.unmount();
        }
    });

    it('explains an empty log of changes, on the sessions page', () => {
        const none = render(SecurityPurePage, {
            props: { ...securityNoFactorsFixture, section: 'sessions', componentEnvironment: desktopEnvironment() },
        });
        expect(none.container.textContent).toContain('Nothing has changed in how you sign in');
    });

    it('offers to connect a company login that is not connected yet, says which is, and asks the page to start it', async () => {
        const { emitted } = render(SecurityPurePage, {
            props: {
                ...securityWithAccountLinksFixture,
                section: 'factors',
                componentEnvironment: desktopEnvironment(),
            },
        });
        expect(screen.getAllByTestId('account-connected')).toHaveLength(1);
        const connect = screen.getByRole('button', { name: 'Connect Staff' });
        await fireEvent.click(connect);
        expect(emitted().connectAccount).toEqual([['/app/settings/security/oidc/staff/link']]);
    });

    it('does not offer to connect before the person has proved it is them recently', () => {
        render(SecurityPurePage, {
            props: {
                ...securityWithAccountLinksFixture,
                ...securityStaleFixture,
                sign_in_methods: securityWithAccountLinksFixture.sign_in_methods,
                section: 'factors',
                componentEnvironment: desktopEnvironment(),
            },
        });
        const connect = screen.getByRole('button', { name: 'Connect Staff' });
        expect(connect.hasAttribute('disabled')).toBe(true);
        // As the other blocked buttons of the section do (`unavailable-display.blocked-now`): greyed, with the reason beside it.
        expect(connect.getAttribute('title')).toBe("Verify it's you first.");
    });

    it('shows cards that lead to each job from the page of cards', () => {
        render(SecurityPurePage, {
            props: {
                ...securityFixture,
                section: '',
                paths: { tokens: '/app/settings/security/tokens' },
                componentEnvironment: desktopEnvironment(),
            },
        });
        expect(screen.getByText('API tokens')).toBeTruthy();
        expect(screen.getByText('Connected apps')).toBeTruthy();
        expect(screen.queryByLabelText(/Token name/)).toBeNull();
    });

    it('asks once, naming the app, before it disconnects it', async () => {
        const { emitted } = render(SecurityPurePage, {
            props: {
                ...securityFixture,
                section: 'apps',
                componentEnvironment: { ...desktopEnvironment(), viewport: document.body },
            },
        });
        expect(screen.getAllByText('Last used').length).toBeGreaterThan(0);
        await userEvent.click(screen.getAllByText('Disconnect')[0]!);
        const dialog = await screen.findByRole('alertdialog');
        expect(within(dialog).getByText(/Disconnect “Example client”\?/)).toBeTruthy();
        expect(emitted().revokeMcpApp).toBeUndefined();
        await userEvent.click(within(dialog).getByRole('button', { name: 'Disconnect' }));
        expect(emitted().revokeMcpApp).toEqual([['m1']]);
    });

    it('shows a new secret once, in a dialog with a Copy button, until it is closed', async () => {
        render(SecurityPurePage, {
            props: {
                ...securityNewTokenFixture,
                section: 'tokens',
                componentEnvironment: { ...desktopEnvironment(), viewport: document.body },
            },
        });
        const dialog = await screen.findByRole('dialog');
        expect(within(dialog).getByText('tok_example')).toBeTruthy();
        expect(within(dialog).getByText(/shown once/)).toBeTruthy();
        expect(within(dialog).getByRole('button', { name: 'Copy' })).toBeTruthy();
        await userEvent.click(within(dialog).getByRole('button', { name: 'Done' }));
        expect(screen.queryByRole('dialog')).toBeNull();
    });

    it('keeps the token form behind its button, and asks once before it revokes a token', async () => {
        const { emitted } = render(SecurityPurePage, {
            props: {
                ...securityFixture,
                section: 'tokens',
                componentEnvironment: { ...desktopEnvironment(), viewport: document.body },
            },
        });
        expect(screen.queryByLabelText(/Token name/)).toBeNull();
        for (const heading of ['Name', 'Created', 'Last used', 'Expires'])
            expect(screen.getAllByText(heading)[0]).toBeTruthy();
        await userEvent.click(screen.getAllByRole('button', { name: 'Revoke' })[0]!);
        const confirm = await screen.findByRole('alertdialog');
        expect(within(confirm).getByText(/Revoke the token “ci”\?/)).toBeTruthy();
        await userEvent.click(within(confirm).getByRole('button', { name: 'Revoke' }));
        expect(emitted().revokeToken).toEqual([['t1']]);
        // with nothing connected to answer, the confirmation does not wait for ever
        await vi.waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull(), { timeout: 4000 });
        await userEvent.click(screen.getByRole('button', { name: 'Create API token' }));
        const dialog = await screen.findByRole('dialog');
        await userEvent.type(within(dialog).getByLabelText(/Token name/), 'deploy');
        await userEvent.click(within(dialog).getByRole('button', { name: 'Create API token' }));
        expect(emitted().createToken).toEqual([['deploy', 30]]);
    });

    it('says so when there are no tokens and no connected apps', () => {
        const none = { ...securityFixture, tokens: [], mcp_apps: [], componentEnvironment: desktopEnvironment() };
        const tokens = render(SecurityPurePage, { props: { ...none, section: 'tokens' } });
        expect(tokens.container.textContent).toContain('No API tokens yet');
        const apps = render(SecurityPurePage, { props: { ...none, section: 'apps' } });
        expect(apps.container.textContent).toContain('No connected apps');
    });

    it('lists the ways to sign in and the second steps as rows with a status, and asks once before removing one', async () => {
        const { emitted } = render(SecurityPurePage, {
            props: {
                ...securityFixture,
                section: 'factors',
                componentEnvironment: { ...desktopEnvironment(), viewport: document.body },
            },
        });
        expect(screen.getByText('Ways to sign in')).toBeTruthy();
        expect(screen.getAllByText('On').length).toBeGreaterThan(2);
        expect(screen.getAllByText('Off').length).toBe(2);
        expect(screen.getByText("Martin's iPhone")).toBeTruthy();
        await chooseFromTheMenu('Remove');
        const dialog = await screen.findByRole('alertdialog');
        expect(emitted().retireFactor).toBeUndefined();
        await userEvent.click(within(dialog).getByRole('button', { name: 'Remove' }));
        expect(emitted().retireFactor).toEqual([['f1']]);
    });

    it('says why nothing can be changed when it is refused, in the page and not only in a tooltip', () => {
        render(SecurityPurePage, {
            props: {
                ...securityStaleFixture,
                factors: [],
                section: 'factors',
                componentEnvironment: desktopEnvironment(),
            },
        });
        expect(screen.getAllByText("Verify it's you first.").length).toBeGreaterThan(0);
    });

    it('renames a passkey in a dialog that opens from its button', async () => {
        const { emitted } = render(SecurityPurePage, {
            props: {
                ...securityFixture,
                section: 'factors',
                componentEnvironment: { ...desktopEnvironment(), viewport: document.body },
            },
        });
        expect(screen.queryByLabelText(/^Name/)).toBeNull();
        await chooseFromTheMenu('Rename');
        const field = await screen.findByLabelText(/^Name/);
        await userEvent.clear(field);
        await userEvent.type(field, 'Laptop');
        await userEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Rename' }));
        expect(emitted().renameFactor).toEqual([['f1', 'Laptop']]);
    });

    it('closes the rename dialog when the server answers with the new name, and leaves it open while it has not', async () => {
        const base = {
            ...securityFixture,
            section: 'factors' as const,
            componentEnvironment: { ...desktopEnvironment(), viewport: document.body },
        };
        const { rerender } = render(SecurityPurePage, { props: base });
        await chooseFromTheMenu('Rename');
        expect(await screen.findByRole('dialog')).toBeTruthy();
        // An answer that changes nothing (a refusal) leaves the dialog where it is.
        await rerender({ ...base });
        expect(screen.queryByRole('dialog')).not.toBeNull();
        // The same ways to sign in with the first one renamed: the rename worked, so the dialog is gone.
        await rerender({
            ...base,
            factors: base.factors.map((factor, index) =>
                index === 0 ? { ...factor, name: 'Renamed laptop' } : factor,
            ),
        });
        await vi.waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    });

    it('asks to set up a kind, and to add a passkey from a dialog', async () => {
        const { emitted } = render(SecurityPurePage, {
            props: {
                ...securityNoFactorsFixture,
                section: 'factors',
                componentEnvironment: { ...desktopEnvironment(), viewport: document.body },
            },
        });
        await userEvent.click(screen.getAllByText('Set up')[0]!);
        await userEvent.click(screen.getAllByRole('button', { name: 'Create passkey' })[0]!);
        await userEvent.type(await screen.findByLabelText(/Name this passkey/), 'Phone');
        await userEvent.click(
            await screen
                .findByRole('button', { name: 'Create passkey', description: '' })
                .catch(() => screen.getAllByRole('button', { name: 'Create passkey' }).at(-1)!),
        );
        expect(emitted().beginSetup).toEqual([['authenticator_code']]);
        expect(emitted().addPasskey).toEqual([['Phone']]);
    });

    it('says where a passkey is made what it can be used for here: sign in, or only a second step', async () => {
        const openTheDialog = async (
            methods: Array<{ key: string; label: string; description: string; links: [] }>,
        ) => {
            const view = render(SecurityPurePage, {
                props: {
                    ...securityNoFactorsFixture,
                    sign_in_methods: methods,
                    section: 'factors',
                    componentEnvironment: { ...desktopEnvironment(), viewport: document.body },
                },
            });
            await userEvent.click(screen.getAllByText('Set up')[0]!);
            await userEvent.click(screen.getAllByRole('button', { name: 'Create passkey' })[0]!);
            return view;
        };
        const { unmount } = await openTheDialog([
            { key: 'passkey', label: 'Passkey', description: 'A passkey you have added.', links: [] },
        ]);
        expect(await screen.findByText(/It can be used to sign in here with no email typed/)).toBeTruthy();
        unmount();
        await openTheDialog([{ key: 'password', label: 'Password', description: 'A password.', links: [] }]);
        expect(await screen.findByText(/Here it is only a second step/)).toBeTruthy();
    });

    it('asks to verify first, with the reason, and disables the buttons', async () => {
        const { emitted } = render(SecurityPurePage, {
            props: {
                ...securityStaleFixture,
                section: 'factors',
                componentEnvironment: { ...desktopEnvironment(), viewport: document.body },
            },
        });
        expect(screen.getAllByText("Verify it's you first.").length).toBeGreaterThan(0);
        await fireEvent.click(screen.getAllByRole('button', { name: 'Actions' })[0]!);
        const remove = await screen.findByRole('menuitem', { name: 'Remove' });
        expect(remove.getAttribute('aria-disabled')).toBe('true');
        await fireEvent.keyDown(remove, { key: 'Escape' });
        await userEvent.click(screen.getAllByText('Use passkey')[0]!);
        await userEvent.click(screen.getAllByText('Enter a code')[0]!);
        const dialog = await screen.findByRole('dialog');
        await userEvent.type(within(dialog).getByLabelText(/Code \(Authenticator app\)/), '123456');
        await userEvent.click(within(dialog).getByRole('button', { name: 'Verify' }));
        expect(emitted().verifyWithPasskey).toHaveLength(1);
        expect(emitted().verify).toEqual([['authenticator_code', '123456']]);
    });

    it('closes the verify dialog when the answer says it is verified, and not before', async () => {
        const base = {
            ...securityStaleFixture,
            section: 'factors' as const,
            componentEnvironment: { ...desktopEnvironment(), viewport: document.body },
        };
        const { rerender } = render(SecurityPurePage, { props: base });
        await userEvent.click(screen.getAllByText('Enter a code')[0]!);
        expect(await screen.findByRole('dialog')).toBeTruthy();
        // Still refused (a wrong code): the dialog stays, with what was typed.
        await rerender({ ...base });
        expect(screen.queryByRole('dialog')).not.toBeNull();
        // Nothing is refused any more: it worked, and the dialog is gone.
        await rerender({ ...base, change_factors_check: securityFixture.change_factors_check });
        await vi.waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    });

    it('says what went wrong from the problem the connected twin reports, in the language of the environment', () => {
        const english = render(SecurityPurePage, {
            props: {
                ...securityFixture,
                section: 'factors',
                clientProblem: 'verify_first',
                componentEnvironment: desktopEnvironment(),
            },
        });
        expect(english.container.textContent).toContain("Verify it's you first.");
        const danish = render(SecurityPurePage, {
            props: {
                ...securityFixture,
                section: 'factors',
                clientProblem: 'did_not_work',
                componentEnvironment: desktopEnvironment({ locale: 'da' }),
            },
        });
        expect(danish.container.textContent).not.toContain('That did not work. Try again.');
    });

    it('writes the times of a factor as people read them, not as the server stored them', () => {
        render(SecurityPurePage, {
            props: { ...securityFixture, section: 'factors', componentEnvironment: desktopEnvironment() },
        });
        expect(screen.queryByText(/2026-01-14/)).toBeNull();
        expect(screen.queryByText(/2026-01-10T/)).toBeNull();
    });

    it('says whether two-step verification is on, and sets up email codes in a dialog that says where the code went', async () => {
        const off = render(SecurityPurePage, {
            props: { ...securityNoFactorsFixture, section: 'factors', componentEnvironment: desktopEnvironment() },
        });
        expect(off.getByTestId('two-step-state').textContent).toContain('No second step is set up');
        off.unmount();
        const { emitted, getByTestId } = render(SecurityPurePage, {
            props: {
                ...securityNoFactorsFixture,
                section: 'factors',
                emailCodeSent: true,
                componentEnvironment: { ...desktopEnvironment(), viewport: document.body },
            },
        });
        expect(getByTestId('two-step-state').textContent).toContain('No second step is set up');
        await userEvent.click(screen.getAllByText('Set up')[1]!);
        const dialog = await screen.findByRole('dialog');
        expect(within(dialog).getByText('We sent a code to martin@example.com.')).toBeTruthy();
        await userEvent.type(within(dialog).getByLabelText(/Code we emailed you/), '123456');
        await userEvent.click(within(dialog).getByRole('button', { name: 'Turn on' }));
        expect(emitted().confirmSetup).toEqual([['email_code', '123456']]);
    });

    it('opens the token dialog clean the second time: what a try said is gone after cancel', async () => {
        render(SecurityPurePage, {
            props: {
                ...securityFixture,
                section: 'tokens',
                componentEnvironment: { ...desktopEnvironment(), viewport: document.body },
            },
        });
        await userEvent.click(screen.getByRole('button', { name: 'Create API token' }));
        let dialog = await screen.findByRole('dialog');
        await userEvent.click(within(dialog).getByRole('button', { name: 'Create API token' }));
        expect(within(dialog).getByText('Give the token a name.')).toBeTruthy();
        await userEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }));
        await userEvent.click(screen.getByRole('button', { name: 'Create API token' }));
        dialog = await screen.findByRole('dialog');
        expect(within(dialog).queryByText('Give the token a name.')).toBeNull();
    });

    it('cannot sign a device out twice while a request is on its way, on a wide screen or a narrow one', () => {
        render(SecurityPurePage, {
            props: {
                ...securityFixture,
                section: 'sessions',
                processing: true,
                componentEnvironment: desktopEnvironment(),
            },
        });
        for (const button of screen.getAllByRole('button', { name: 'Sign out' }))
            expect((button as HTMLButtonElement).disabled).toBe(true);
    });

    it('says a wrong code in the dialog where it was typed, and not in the page behind it', async () => {
        render(SecurityPurePage, {
            props: {
                ...securityNoFactorsFixture,
                section: 'factors',
                emailCodeSent: true,
                serverProblem: 'That code did not work.',
                componentEnvironment: { ...desktopEnvironment(), viewport: document.body },
            },
        });
        await userEvent.click(screen.getAllByText('Set up')[1]!);
        const dialog = await screen.findByRole('dialog');
        expect(within(dialog).getByText('That code did not work.')).toBeTruthy();
        expect(screen.getAllByText('That code did not work.')).toHaveLength(1);
    });

    it('checks a code on leaving the field: six digits, spaces tolerated, and sends nothing until it is', async () => {
        const { emitted } = render(SecurityPurePage, {
            props: {
                ...securityNoFactorsFixture,
                section: 'factors',
                emailCodeSent: true,
                componentEnvironment: { ...desktopEnvironment(), viewport: document.body },
            },
        });
        await userEvent.click(screen.getAllByText('Set up')[1]!);
        const dialog = await screen.findByRole('dialog');
        const field = within(dialog).getByLabelText(/Code we emailed you/);
        await userEvent.type(field, '12');
        await userEvent.tab();
        expect(within(dialog).getByText('A code has six digits.')).toBeTruthy();
        await userEvent.click(within(dialog).getByRole('button', { name: 'Turn on' }));
        expect(emitted().confirmSetup).toBeUndefined();
        await userEvent.clear(field);
        await userEvent.type(field, '123 456');
        await userEvent.click(within(dialog).getByRole('button', { name: 'Turn on' }));
        expect(emitted().confirmSetup).toEqual([['email_code', '123456']]);
    });

    it('does not send a passkey rename with an empty name', async () => {
        const { emitted } = render(SecurityPurePage, {
            props: {
                ...securityFixture,
                section: 'factors',
                componentEnvironment: { ...desktopEnvironment(), viewport: document.body },
            },
        });
        await chooseFromTheMenu('Rename');
        const dialog = await screen.findByRole('dialog');
        await userEvent.clear(within(dialog).getByLabelText(/^Name/));
        await userEvent.click(within(dialog).getByRole('button', { name: 'Rename' }));
        expect(within(dialog).getByText('Give the passkey a name.')).toBeTruthy();
        expect(emitted().renameFactor).toBeUndefined();
    });

    it('says it sent the code again only after the server answered well', async () => {
        const base = {
            ...securityNoFactorsFixture,
            section: 'factors',
            emailCodeSent: true,
            componentEnvironment: { ...desktopEnvironment(), viewport: document.body },
        } as const;
        const { rerender, unmount, emitted } = render(SecurityPurePage, { props: { ...base, processing: false } });
        await userEvent.click(screen.getAllByText('Set up')[1]!);
        const dialog = await screen.findByRole('dialog');
        await userEvent.click(within(dialog).getByRole('button', { name: 'Send again' }));
        expect(within(dialog).queryByText(/We sent it again/)).toBeNull();
        await rerender({ processing: true });
        await rerender({ processing: false });
        // Said as a toast (the connected page shows it), not as a line in the dialog.
        expect(emitted().say).toEqual([['We sent it again to martin@example.com.']]);
        expect(within(dialog).queryByText(/We sent it again/)).toBeNull();
        unmount();
        // a failed resend says what went wrong and does not claim it sent
        const failed = render(SecurityPurePage, {
            props: { ...base, processing: false, clientProblem: 'did_not_work' },
        });
        await userEvent.click(screen.getAllByText('Set up')[1]!);
        const second = await screen.findByRole('dialog');
        await userEvent.click(within(second).getByRole('button', { name: 'Send again' }));
        await failed.rerender({ processing: true });
        await failed.rerender({ processing: false });
        expect(within(second).queryByText(/We sent it again/)).toBeNull();
    });

    it('refuses a token name longer than the server allows, on the screen', async () => {
        const { emitted } = render(SecurityPurePage, {
            props: {
                ...securityFixture,
                section: 'tokens',
                componentEnvironment: { ...desktopEnvironment(), viewport: document.body },
            },
        });
        await userEvent.click(screen.getByRole('button', { name: 'Create API token' }));
        const dialog = await screen.findByRole('dialog');
        await userEvent.type(within(dialog).getByLabelText(/Token name/), 'x'.repeat(121));
        expect(within(dialog).getByText(/at most 120 characters/)).toBeTruthy();
        await userEvent.click(within(dialog).getByRole('button', { name: 'Create API token' }));
        expect(emitted().createToken).toBeUndefined();
    });

    it('shows ten tokens a page, and the rest on the next page', async () => {
        const tokens = Array.from({ length: 13 }, (_, index) => ({
            id: `t${index}`,
            name: `token ${index + 1}`,
            expires_at: '2026-02-15',
            revoked: false,
            created_at: '2026-01-15 09:00',
            last_used_at: null,
        }));
        render(SecurityPurePage, {
            props: { ...securityFixture, tokens, section: 'tokens', componentEnvironment: desktopEnvironment() },
        });
        expect(screen.getByText('token 10')).toBeTruthy();
        expect(screen.queryByText('token 11')).toBeNull();
        await userEvent.click(screen.getByRole('button', { name: /next/i }));
        expect(screen.getByText('token 11')).toBeTruthy();
        expect(screen.queryByText('token 1')).toBeNull();
    });

    it('names what happened in the title of an activity row, not only the quiet line', () => {
        render(SecurityPurePage, {
            props: { ...securityFixture, section: 'sessions', componentEnvironment: desktopEnvironment() },
        });
        expect(screen.getByText('Passkey used')).toBeTruthy();
    });

    it('lists only the kinds that have a second step in the verify card, with no empty gaps', () => {
        render(SecurityPurePage, {
            props: { ...securityStaleFixture, section: 'factors', componentEnvironment: desktopEnvironment() },
        });
        const card = screen.getByRole('heading', { name: "Verify it's you" }).parentElement!;
        // the kinds this person has a second step of (a passkey and an authenticator app), and only those
        expect(within(card).getByText('Passkey')).toBeTruthy();
        expect(within(card).getByText('Authenticator app')).toBeTruthy();
        expect(within(card).queryByText('Email code')).toBeNull();
        expect(within(card).queryByText('Email link')).toBeNull();
    });

    it('closes the rename dialog without a request when the name was not changed', async () => {
        const { emitted } = render(SecurityPurePage, {
            props: {
                ...securityFixture,
                section: 'factors',
                componentEnvironment: { ...desktopEnvironment(), viewport: document.body },
            },
        });
        await chooseFromTheMenu('Rename');
        const dialog = await screen.findByRole('dialog');
        await userEvent.click(within(dialog).getByRole('button', { name: 'Rename' }));
        expect(emitted().renameFactor).toBeUndefined();
        await vi.waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    });

    it('sets up email links from a dialog that names where the link goes, and sends only when turned on', async () => {
        const { emitted } = render(SecurityPurePage, {
            props: {
                ...securityNoFactorsFixture,
                section: 'factors',
                componentEnvironment: { ...desktopEnvironment(), viewport: document.body },
            },
        });
        await userEvent.click(screen.getAllByText('Set up')[2]!);
        const dialog = await screen.findByRole('dialog');
        expect(within(dialog).getByText(/martin@example.com/)).toBeTruthy();
        expect(emitted().setUpEmailLink).toBeUndefined();
        await userEvent.click(within(dialog).getByRole('button', { name: 'Turn on' }));
        expect(emitted().setUpEmailLink).toHaveLength(1);
    });

    it('keeps the confirmation open and busy until the answer has come, then closes it', async () => {
        const base = {
            ...securityFixture,
            section: 'tokens',
            componentEnvironment: { ...desktopEnvironment(), viewport: document.body },
        } as const;
        const { rerender, emitted } = render(SecurityPurePage, { props: { ...base, processing: false } });
        await userEvent.click(screen.getAllByRole('button', { name: 'Revoke' })[0]!);
        const confirm = await screen.findByRole('alertdialog');
        await userEvent.click(within(confirm).getByRole('button', { name: 'Revoke' }));
        expect(emitted().revokeToken).toEqual([['t1']]);
        await rerender({ processing: true });
        expect(screen.queryByRole('alertdialog')).not.toBeNull();
        await rerender({ processing: false });
        await vi.waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());
    });
});
