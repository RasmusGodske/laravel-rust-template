import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { renderFormPanel } from './FormPanel.harness';

describe('FormPanel', () => {
    it('holds the fields and one button, and no Cancel', () => {
        const f = renderFormPanel();
        expect(f.field('Name')).not.toBeNull();
        expect(f.field('Email')).not.toBeNull();
        expect(f.container.querySelectorAll('button')).toHaveLength(1);
        expect(f.submitButton().textContent).toContain('Save');
    });

    it('sends the form when the button is pressed', async () => {
        const f = renderFormPanel();
        await userEvent.click(f.submitButton());
        expect(f.emitted().submit).toHaveLength(1);
    });

    it('shows it is busy while processing, and cannot be pressed twice', async () => {
        const f = renderFormPanel({ processing: true });
        await userEvent.click(f.submitButton());
        expect(f.emitted().submit).toBeUndefined();
    });

    it('shows the fields with no button when the form may be read and not sent', () => {
        const f = renderFormPanel({ submittable: false });
        expect(f.field('Name')).not.toBeNull();
        expect(f.hasSubmitButton()).toBe(false);
    });

    it('says what happens next under the button, only when it is given', () => {
        expect(renderFormPanel().hasText('You get an email.')).toBe(false);
        expect(renderFormPanel({ after: 'You get an email.' }).hasText('You get an email.')).toBe(true);
    });
});
