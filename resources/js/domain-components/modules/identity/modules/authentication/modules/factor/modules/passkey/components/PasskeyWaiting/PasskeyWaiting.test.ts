import userEvent from '@testing-library/user-event';
import { render, screen } from '@testing-library/vue';
import { desktopEnvironment } from '@/domain-components/modules/support/modules/testing/componentEnvironment';
import { describe, expect, it } from 'vitest';
import { PasskeyWaiting } from '.';

describe('PasskeyWaiting', () => {
    it('says it waits for the passkey, and a plain Cancel drops the request without any error text', async () => {
        const { emitted } = render(PasskeyWaiting, { props: { componentEnvironment: desktopEnvironment() } });
        expect(screen.getByRole('status').textContent).toContain('Waiting for your passkey');
        expect(document.querySelector('.text-destructive')).toBeNull();
        await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
        expect(emitted().cancel).toHaveLength(1);
    });
});
