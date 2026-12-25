import { describe, expect, it } from 'vitest';
import { visibleServerProblem } from './dismissedProblem';

describe('visibleServerProblem', () => {
    it('shows what the server said', () => {
        expect(visibleServerProblem('That did not work.', null)).toBe('That did not work.');
    });

    it('hides the message the person dismissed', () => {
        expect(visibleServerProblem('That did not work.', 'That did not work.')).toBeNull();
    });

    it('shows a different message, and the same one again once the dismissal is forgotten', () => {
        expect(visibleServerProblem('Another.', 'That did not work.')).toBe('Another.');
        expect(visibleServerProblem('That did not work.', null)).toBe('That did not work.');
    });

    it('shows nothing when the server said nothing', () => {
        expect(visibleServerProblem(null, 'That did not work.')).toBeNull();
    });
});
