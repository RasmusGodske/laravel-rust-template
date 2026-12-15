import { render } from '@testing-library/vue';
import { defineComponent, h } from 'vue';
import { describe, expect, it } from 'vitest';
import { useOnline } from './useOnline';

function mountOnline() {
    let state!: ReturnType<typeof useOnline>;
    render(
        defineComponent({
            setup() {
                state = useOnline();
                return () => h('div');
            },
        }),
    );
    return state;
}

describe('useOnline', () => {
    it('follows the connection, and gives the reason an action is disabled', () => {
        const state = mountOnline();
        expect(state.online.value).toBe(true);
        Object.defineProperty(navigator, 'onLine', { configurable: true, value: false });
        window.dispatchEvent(new Event('offline'));
        expect(state.online.value).toBe(false);
        expect(state.offlineReason).toBe('This needs a connection.');
        Object.defineProperty(navigator, 'onLine', { configurable: true, value: true });
        window.dispatchEvent(new Event('online'));
        expect(state.online.value).toBe(true);
    });
});
