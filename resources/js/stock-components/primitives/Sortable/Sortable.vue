<script lang="ts">
/**
 * Canonical Sortable primitive: a list a person reorders by dragging. It is vuedraggable (SortableJS) underneath, so
 * the drag, the animation and the ghost are what that gives: pass what `<draggable>` takes (`itemKey`, `tag`,
 * `handle`, `animation`, `ghostClass`, `chosenClass`, `disabled`, and the `#item` slot) and a `v-model`.
 *
 * The page saves the new order in `@drag`: it runs when a drag has ended, with SortableJS's `end` event.
 *
 * Import as: import { Sortable } from '@/stock-components/primitives/Sortable'.
 */
import { defineComponent, h, onBeforeUnmount, ref } from 'vue';
import type { PropType } from 'vue';
import draggable from 'vuedraggable';
import './sortable.css';

const classTokens = (classes: unknown): string[] => (typeof classes === 'string' ? classes.split(/\s+/).filter(Boolean) : []);

/** Tells the listeners the page bound for a SortableJS event (`onEnd`, `onStart`, ...), which `...attrs` would otherwise be replaced by ours. */
function tellListeners(attrs: Record<string, unknown>, event: string, payload: unknown): void {
    const listener = attrs[`on${event.charAt(0).toUpperCase()}${event.slice(1)}`];
    for (const handler of Array.isArray(listener) ? listener : listener ? [listener] : []) (handler as (payload: unknown) => void)(payload);
}

// A render function, not a template: vuedraggable finds each row's element from the vnode its `#item` slot returns, so the
// slot must be handed to it as it is. A template's `<slot>` outlet would wrap the row in a fragment, and a person's drag
// would no longer know which row it picked up.
export default defineComponent({
    name: 'Sortable',
    inheritAttrs: false,
    props: {
        /** The list. */
        modelValue: { type: Array as PropType<unknown[]>, required: true },
        /** The part of a row a person grabs (a CSS selector inside the row); the whole row when left out. */
        handle: { type: String, default: undefined },
        /**
         * The one direction an item moves in while it is dragged: `vertical` (up and down) or `horizontal` (left and
         * right). The item then slides only that way and never past the list's edges, however the pointer wanders.
         * Without it the dragged item follows the pointer anywhere.
         */
        axis: { type: String as PropType<'vertical' | 'horizontal' | null>, default: null },
        /** A list that cannot be reordered at the moment. */
        disabled: { type: Boolean, default: false },
        /** The page's handler once a drag has ended (`@drag` binds here), with SortableJS's `end` event. */
        onDrag: { type: Function as PropType<(event: unknown) => unknown>, default: undefined },
    },
    emits: ['update:modelValue'],
    setup(props, { attrs, slots, emit }) {
        const list = ref<{ $el: HTMLElement } | null>(null);
        /** A drag ended: the page's `end` listeners are told, then its `@drag` runs. */
        const dragEnded = (payload: unknown): void => {
            tellListeners(attrs, 'end', payload);
            props.onDrag?.(payload);
        };
        const root = (): HTMLElement | null => list.value?.$el ?? null;

        // Keeping a dragged item on its axis, inside the list. The floating copy lives inside the list's own element
        // (`fallbackOnBody` is off) and SortableJS moves it on each pointer move (its transform is a matrix); once a
        // frame this takes out the other direction and anything past an edge. Nothing outside the list is read or listened to.
        let stopAxis: (() => void) | null = null;
        const keepOnAxis = (): void => {
            stopAxis?.();
            const axis = props.axis;
            const area = root();
            if (!axis || !area) return;
            const copyClass = classTokens(attrs.fallbackClass)[0] ?? 'stock-sortable-lifted';
            let frame = 0;
            const clampCopy = (): void => {
                frame = requestAnimationFrame(clampCopy);
                const copy = area.querySelector<HTMLElement>(`.${copyClass}`);
                const match = copy && /matrix\(([^)]+)\)/.exec(copy.style.transform);
                if (!copy || !match) return;
                const [a, b, c, d, dx, dy] = match[1].split(',').map(Number);
                const box = copy.getBoundingClientRect();
                const bounds = area.getBoundingClientRect();
                const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), Math.max(min, max));
                const x = axis === 'vertical' ? 0 : clamp(dx, bounds.left - (box.left - dx), bounds.right - box.width - (box.left - dx));
                const y = axis === 'horizontal' ? 0 : clamp(dy, bounds.top - (box.top - dy), bounds.bottom - box.height - (box.top - dy));
                const next = `matrix(${a},${b},${c},${d},${x},${y})`;
                if (copy.style.transform !== next) copy.style.transform = next;
            };
            frame = requestAnimationFrame(clampCopy);
            stopAxis = () => {
                cancelAnimationFrame(frame);
                stopAxis = null;
            };
        };
        onBeforeUnmount(() => stopAxis?.());
        return () =>
            h(
                draggable,
                {
                    ref: list,
                    modelValue: props.modelValue,
                    handle: props.handle,
                    disabled: props.disabled,
                    // Every list drags the same way: the item lifts and follows the pointer (SortableJS's own floating copy,
                    // not the browser's drag image, so it can be styled and held on its axis), a dashed spot shows where it
                    // lands and the others slide aside. A page's own options below win.
                    animation: 180,
                    forceFallback: true,
                    fallbackOnBody: false,
                    chosenClass: 'stock-sortable-chosen',
                    ghostClass: 'stock-sortable-drop',
                    fallbackClass: 'stock-sortable-lifted',
                    ...attrs,
                    'onUpdate:modelValue': (next: unknown[]) => emit('update:modelValue', next),
                    onStart: (payload: unknown) => {
                        root()?.classList.add('stock-sortable-dragging');
                        keepOnAxis();
                        tellListeners(attrs, 'start', payload);
                    },
                    onEnd: (payload: unknown) => {
                        root()?.classList.remove('stock-sortable-dragging');
                        stopAxis?.();
                        dragEnded(payload);
                    },
                },
                slots,
            );
    },
});
</script>
