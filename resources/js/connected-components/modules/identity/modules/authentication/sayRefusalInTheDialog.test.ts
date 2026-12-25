import { ref } from 'vue';
import { describe, expect, it, vi } from 'vitest';
import { sayRefusalInTheDialog, type RefusalState } from './sayRefusalInTheDialog';

describe('sayRefusalInTheDialog', () => {
    it('stops the window of its own, says the try did not work and ends the busy state', () => {
        const state: RefusalState = { problem: ref(null), processing: ref(true) };
        const preventDefault = vi.fn();
        sayRefusalInTheDialog({ preventDefault }, state);
        expect(preventDefault).toHaveBeenCalledOnce();
        expect(state.problem.value).toBe('did_not_work');
        expect(state.processing.value).toBe(false);
    });
});
