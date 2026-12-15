import { afterEach, describe, expect, it } from 'vitest';
import { createComponentEnvironment } from '@/stock-components/testing/componentEnvironment';
import { overlayContainer } from './overlayContainer';

afterEach(() => {
    document.body.innerHTML = '';
});

describe('overlayContainer', () => {
    it('is the dialog a trigger sits in, so a picker opened in a dialog stays inside it', () => {
        document.body.innerHTML = '<div role="dialog" id="dialog"><button id="trigger">Open</button></div>';
        const viewport = document.createElement('div');
        const trigger = document.getElementById('trigger');

        expect(overlayContainer(trigger, createComponentEnvironment({ viewport }))).toBe(document.getElementById('dialog'));
    });

    it("is the environment's viewport for a trigger outside any dialog", () => {
        document.body.innerHTML = '<button id="trigger">Open</button>';
        const viewport = document.createElement('div');

        expect(overlayContainer(document.getElementById('trigger'), createComponentEnvironment({ viewport }))).toBe(viewport);
    });

    it('is nothing while the viewport is not drawn yet, so the overlay renders where it is', () => {
        expect(overlayContainer(null, createComponentEnvironment({ viewport: null }))).toBeUndefined();
    });
});
