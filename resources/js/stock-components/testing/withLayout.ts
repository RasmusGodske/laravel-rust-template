/**
 * happy-dom has no layout engine: every element is empty at 0,0, and the agent's cursor never goes to an element
 * with no place on the page. A test of what an agent does gives every element a place for its duration.
 */
const BOX = { x: 40, y: 40, left: 40, top: 40, right: 140, bottom: 70, width: 100, height: 30, toJSON: () => ({}) } as DOMRect;

/** Gives every element a place on the page; returns what puts the empty rects back. */
export function giveElementsAPlace(): () => void {
    const original = HTMLElement.prototype.getBoundingClientRect;
    HTMLElement.prototype.getBoundingClientRect = () => BOX;

    return () => {
        HTMLElement.prototype.getBoundingClientRect = original;
    };
}
