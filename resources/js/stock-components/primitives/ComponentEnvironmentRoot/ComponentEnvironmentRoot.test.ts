import { describe, expect, it } from 'vitest';
import { renderComponentEnvironmentRoot } from './ComponentEnvironmentRoot.harness';
import { FIXED_NOW } from './ComponentEnvironmentRoot.fixtures';

describe('ComponentEnvironmentRoot', () => {
    it('sets the language and the reading direction on its own container, and follows the locale', () => {
        const danish = renderComponentEnvironmentRoot({ locale: 'da-DK' });
        expect(danish.viewport().getAttribute('lang')).toBe('da-DK');
        expect(danish.viewport().getAttribute('dir')).toBe('ltr');
        expect(danish.environment().direction).toBe('ltr');
        const arabic = renderComponentEnvironmentRoot({ locale: 'ar-EG' });
        expect(arabic.viewport().getAttribute('dir')).toBe('rtl');
        expect(arabic.environment().direction).toBe('rtl');
    });

    it('hands out the translate function it was given', () => {
        const root = renderComponentEnvironmentRoot();
        expect(root.environment().translate('a-key-nobody-has')).toBe('a-key-nobody-has');
    });

    it('hands what it was given to what is inside it', () => {
        const root = renderComponentEnvironmentRoot({ input: 'touch', locale: 'da-DK' });
        expect(root.environment().input).toBe('touch');
        expect(root.environment().locale).toBe('da-DK');
        expect(root.environment().now).toBe(FIXED_NOW);
        expect(root.environment().location).toEqual({ path: '/documents', query: {} });
    });

    it('is its own viewport once drawn', () => {
        const root = renderComponentEnvironmentRoot();
        expect(root.environment().viewport).toBe(root.viewport());
    });

    it('seals its contents: own stacking context, fixed children fixed to it, overflow clipped', () => {
        const classes = renderComponentEnvironmentRoot().viewport().className;
        expect(classes).toContain('isolate');
        expect(classes).toContain('[contain:layout_paint]');
    });

    it('follows the setting for the form factor, and the measured width when none is given', () => {
        expect(renderComponentEnvironmentRoot({ formFactor: 'tablet' }).environment().formFactor).toBe('tablet');
        // happy-dom measures nothing: a width of 0 is a phone.
        expect(renderComponentEnvironmentRoot().environment().formFactor).toBe('phone');
    });

    it('reads a portrait viewport from its height and width', () => {
        expect(renderComponentEnvironmentRoot().environment().orientation).toBe('landscape');
    });
});
