import { Comment, Fragment, cloneVNode } from 'vue';
import type { VNode } from 'vue';

/** The first real element or component a slot renders. */
function firstChild(nodes: VNode[]): VNode | null {
    for (const node of nodes) {
        if (node.type === Comment) continue;
        if (node.type === Fragment) {
            const inner = firstChild((node.children as VNode[]) ?? []);
            if (inner) return inner;
            continue;
        }
        return node;
    }
    return null;
}

/** A component's root: its element, or for one that renders a fragment (a comment before its element) the element after the fragment's anchor. */
function rootElementOf(root: Node): Element | null {
    if (root instanceof Element) return root;

    return (root as Node & NonDocumentTypeChildNode).nextElementSibling;
}

/**
 * The element a UI SDK popup (menu, date picker) opens from: the first thing the trigger slot renders, carrying the props the UI SDK's trigger
 * part hands over (events, aria, its ref). A component in the slot (a Button) reaches the SDK as its root element,
 * which is what the part binds to.
 */
export function cloneSdkTrigger(
    slotNodes: VNode[],
    sdkProps: Record<string, unknown>,
    extraProps: Record<string, unknown> = {},
    onElement?: (element: Element | null) => void,
): VNode | null {
    const child = firstChild(slotNodes);
    if (!child) return null;
    const sdkRef = sdkProps.ref as ((value: unknown) => void) | undefined;
    const props: Record<string, unknown> = { ...sdkProps, ...extraProps };
    if (typeof sdkRef === 'function') {
        props.ref = (value: unknown) => {
            const element = value && typeof value === 'object' && '$el' in value ? rootElementOf((value as { $el: Node }).$el) : value;
            sdkRef(element);
            onElement?.(element instanceof Element ? element : null);
        };
    }

    return cloneVNode(child, props, true);
}
