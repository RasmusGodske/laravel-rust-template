import { render, screen } from '@testing-library/vue';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { Toast } from './index';

describe('Toast', () => {
    it('says its message as a status, names the decision it answers, and can be closed', async () => {
        const { emitted } = render(Toast, {
            props: { uxDecision: 'action-feedback.worked', dismissLabel: 'Close' },
            slots: { default: 'Saved.' },
        });
        const toast = screen.getByRole('status');
        expect(toast.textContent).toContain('Saved.');
        expect(toast.getAttribute('data-ux-decision')).toBe('action-feedback.worked');
        await userEvent.click(screen.getByRole('button', { name: 'Close' }));
        expect(emitted().dismiss).toHaveLength(1);
    });
});
