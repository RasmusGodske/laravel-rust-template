<script setup lang="ts">
import { cloneVNode, computed, Comment, Fragment, useAttrs, useSlots } from 'vue';
import type { Component, ButtonHTMLAttributes, HTMLAttributes, PropType, VNode } from 'vue';
import { Button as SdkButton } from '@ui-sdk/vue/button';
import { buttonVariants, type ButtonVariants } from '@/stock-components/ui/button';
import { Loader2 } from 'lucide-vue-next';
import { cn } from '@/stock-components/lib/cn';
import { callListeners } from '@/stock-components/lib/pageClickHandlers';
import { stockButtonSizes, type StockButtonSize } from './button.styles';

defineOptions({
    // The attributes go to the SDK button by hand, all but a parent's click listener, which `handleClick` runs: merged into
    // the SDK's own `onClick`, it would make that a list the SDK cannot call.
    inheritAttrs: false,
});

const props = defineProps({
    variant: {
        type: String as PropType<ButtonVariants['variant']>,
        default: undefined,
    },
    size: {
        type: String as PropType<ButtonSize>,
        default: undefined,
    },
    loading: {
        type: Boolean,
        default: false,
    },
    disabled: {
        type: Boolean,
        default: false,
    },
    type: {
        type: String as PropType<ButtonHTMLAttributes['type']>,
        default: 'button',
    },
    as: {
        type: [String, Object, Function] as PropType<string | Component>,
        default: 'button',
    },
    asChild: {
        type: Boolean,
        default: false,
    },
    class: {
        type: [String, Array, Object] as PropType<HTMLAttributes['class']>,
        default: undefined,
    },
});

/** shadcn sizes plus the our own sizes from `button.styles.ts` (e.g. `inline`). */
type ButtonSize = ButtonVariants['size'] | StockButtonSize;

const attrs = useAttrs();
const passthroughAttrs = (): Record<string, unknown> => Object.fromEntries(Object.entries(attrs).filter(([name]) => name !== 'onClick'));

/** Runs the listeners and hands back the first answer, so the button is pending while a promise is. */
const handleClick = (event: MouseEvent, details?: unknown): unknown => callListeners(attrs.onClick, event, details);

const slots = useSlots();

function isStockSize(size: ButtonSize): size is StockButtonSize {
    return typeof size === 'string' && size in stockButtonSizes;
}

// A our own size is not known to the shadcn recipe: hand it no size
// (it falls back to its `default`) and let our size classes override it.
const recipeSize = computed<ButtonVariants['size']>(() => (isStockSize(props.size) ? undefined : props.size));
const stockSizeClass = computed<string | undefined>(() => (isStockSize(props.size) ? stockButtonSizes[props.size] : undefined));

// The pointer and the not-allowed cursor come from the base rule in tokens.css; for the not-allowed cursor to show on a
// disabled button it must take pointer events, which the base recipe turns off.
const buttonCursorClass = 'disabled:pointer-events-auto';

const classes = computed(() =>
    cn(
        buttonVariants({ variant: props.variant, size: recipeSize.value }),
        buttonCursorClass,
        stockSizeClass.value,
        !props.asChild && props.loading && 'relative',
        props.class,
    ),
);

/** The first real element or component the default slot renders (what `asChild` hands the button to). */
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

/** `asChild`: the child element becomes the button, carrying the SDK's props and the canonical's classes. */
function renderAsChild(sdkProps: Record<string, unknown>): VNode | null {
    const child = firstChild(slots.default?.() ?? []);
    return child ? cloneVNode(child, { ...sdkProps, class: classes.value }, true) : null;
}
</script>

<template>
    <!--
        Built on @ui-sdk/vue's Button: it owns the press handling, the pending state of an async
        click handler and the disabled semantics. What stays ours:
        the variant/size recipe (ui/button's cva), the `loading` overlay, `as` and `asChild`.

        The SDK renders a native button; `as` and `asChild` go through its #render slot, which
        is where UI SDK expects a link or another element to take over.

        Loading is a button-only concern : when asChild is true, the wrapper skips all loading
        machinery and renders the slot directly.
    -->
    <SdkButton v-if="asChild" :class="classes" :onClick="handleClick" v-bind="passthroughAttrs()">
        <template #render="{ props: sdkProps }">
            <component :is="{ render: () => renderAsChild(sdkProps) }" />
        </template>
    </SdkButton>
    <SdkButton
        v-else-if="as !== 'button'"
        :class="classes"
        :disabled="disabled || loading ? true : undefined"
        :onClick="handleClick"
        v-bind="passthroughAttrs()"
    >
        <template #render="{ props: sdkProps }">
            <component :is="as" v-bind="sdkProps"><slot /></component>
        </template>
    </SdkButton>
    <SdkButton
        v-else
        :type="type"
        :disabled="disabled || loading ? true : undefined"
        :aria-busy="loading ? true : undefined"
        :class="classes"
        :onClick="handleClick"
        v-bind="passthroughAttrs()"
    >
        <template v-if="loading">
            <span class="pointer-events-none inline-flex items-center justify-center gap-2 opacity-0">
                <slot />
            </span>
            <Loader2 aria-hidden="true" class="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 animate-spin" />
        </template>
        <slot v-else />
    </SdkButton>
</template>
