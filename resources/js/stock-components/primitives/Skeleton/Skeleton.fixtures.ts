/**
 * Skeleton's fixtures: the shapes it takes (a line, a circle, a block), as plain data, which the page's artboards and
 * the tests render. A skeleton has no size of its own, so each shape is the sizing utilities in `class`.
 */
export interface SkeletonStoryArgs {
    /** Sizing/shape utilities (e.g. `h-4 w-48`, `size-12 rounded-full`). */
    class?: string;
}

interface SkeletonStory {
    name: string;
    args: SkeletonStoryArgs;
}

export const skeletonStories: SkeletonStory[] = [
    { name: 'Line', args: { class: 'h-4 w-48' } },
    { name: 'Circle', args: { class: 'size-12 rounded-full' } },
    { name: 'Block', args: { class: 'h-24 w-64' } },
    { name: 'Small', args: { class: 'h-3 w-24' } },
];
