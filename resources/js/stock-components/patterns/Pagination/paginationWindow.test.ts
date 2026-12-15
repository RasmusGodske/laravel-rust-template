import { describe, expect, it } from 'vitest';
import { paginationWindow } from './paginationWindow';

const range = (n: number) => Array.from({ length: n }, (_, i) => i + 1);

describe('paginationWindow', () => {
    it('shows every page when there is a single page', () => {
        expect(paginationWindow(1, 1, 1)).toEqual([1]);
    });

    it('shows every page up to the 2 * onEachSide + 5 threshold (7 pages at onEachSide 1)', () => {
        expect(paginationWindow(4, 7, 1)).toEqual(range(7));
    });

    it('truncates once past the threshold (12 pages), current at the start', () => {
        expect(paginationWindow(1, 12, 1)).toEqual([1, 2, 'ellipsis', 12]);
    });

    it('truncates both sides with the current page in the middle', () => {
        expect(paginationWindow(6, 12, 1)).toEqual([1, 'ellipsis', 5, 6, 7, 'ellipsis', 12]);
    });

    it('truncates only the left side with the current page at the end', () => {
        expect(paginationWindow(12, 12, 1)).toEqual([1, 'ellipsis', 11, 12]);
    });

    it('does not add an ellipsis when the window touches the edge page', () => {
        expect(paginationWindow(3, 12, 1)).toEqual([1, 2, 3, 4, 'ellipsis', 12]);
        expect(paginationWindow(10, 12, 1)).toEqual([1, 'ellipsis', 9, 10, 11, 12]);
    });

    it('handles 50 pages', () => {
        expect(paginationWindow(25, 50, 1)).toEqual([1, 'ellipsis', 24, 25, 26, 'ellipsis', 50]);
        expect(paginationWindow(1, 50, 1)).toEqual([1, 2, 'ellipsis', 50]);
        expect(paginationWindow(50, 50, 1)).toEqual([1, 'ellipsis', 49, 50]);
    });

    it('widens the window with a larger onEachSide', () => {
        expect(paginationWindow(25, 50, 2)).toEqual([1, 'ellipsis', 23, 24, 25, 26, 27, 'ellipsis', 50]);
    });
});
