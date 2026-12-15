import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/vue';
import { createComponentEnvironment } from '@/stock-components/testing/componentEnvironment';
import { StatusMark } from './index';

const componentEnvironment = createComponentEnvironment();

describe('StatusMark', () => {
    it('names its intent and message for a screen reader', () => {
        render(StatusMark, { props: { componentEnvironment, intent: 'destructive', message: 'The file could not be read.' } });

        expect(screen.getByRole('img', { name: 'Error: The file could not be read.' })).toBeTruthy();
    });

    it('is the mark alone, named by its intent, when there is no message', () => {
        render(StatusMark, { props: { componentEnvironment, intent: 'success' } });

        expect(screen.getByRole('img', { name: 'Done' })).toBeTruthy();
    });

    it('can be focused only when it has a message to show', () => {
        render(StatusMark, { props: { componentEnvironment, message: 'No owner yet.' } });
        render(StatusMark, { props: { componentEnvironment, intent: 'info' } });

        expect(screen.getByRole('img', { name: 'Warning: No owner yet.' }).getAttribute('tabindex')).toBe('0');
        expect(screen.getByRole('img', { name: 'Note' }).getAttribute('tabindex')).toBeNull();
    });
});
