<script lang="ts" setup>
/**
 * Canonical MessageScrollerButton — jump-to-end / jump-to-start control.
 * Unlike its siblings, this does NOT delegate to the vendored
 * `ui/message-scroller/MessageScrollerButton` (which renders shadcn's own
 * `Button`) — it composes our canonical `Button` primitive directly, so
 * the jump control picks up the design system's variant/size contract
 * instead of a second, parallel button implementation. The active/click
 * logic below is copied from the vendored base (small, ~15 lines) rather
 * than wrapped, since wrapping would mean rendering two nested buttons.
 *
 * @see resources/design-system/DESIGN.md
 */
import type { HTMLAttributes } from 'vue';
import { ArrowDown } from 'lucide-vue-next';
import { computed } from 'vue';
import { cn } from '@/stock-components/lib/cn';
import { Button } from '@/stock-components/primitives/Button';
import type { ButtonVariants } from '@/stock-components/primitives/Button';
import { useMessageScroller } from './useMessageScroller';
import { useMessageScrollerScrollable } from './useMessageScrollerScrollable';
import type { MessageScrollerButtonDirection } from './message-scroller.types';
import { messageScrollerButtonBase } from './message-scroller.styles';
import { useInjectedTranslate } from '@/stock-components/lib/translations.generated';


interface Props {
    class?: HTMLAttributes['class'];
    direction?: MessageScrollerButtonDirection;
    behavior?: ScrollBehavior;
    variant?: ButtonVariants['variant'];
    size?: ButtonVariants['size'];
}

const props = withDefaults(defineProps<Props>(), {
    direction: 'end',
    behavior: 'smooth',
    variant: 'secondary',
    size: 'icon-sm',
});
const t = useInjectedTranslate();

const { scrollToEnd, scrollToStart } = useMessageScroller();
const scrollable = useMessageScrollerScrollable();

const active = computed(() => (props.direction === 'start' ? scrollable.value.start : scrollable.value.end));

function onClick(event: MouseEvent) {
    if (!active.value) return;
    const target = event.currentTarget as HTMLElement | null;
    target?.blur();
    if (event.defaultPrevented) return;
    if (props.direction === 'start') scrollToStart({ behavior: props.behavior });
    else scrollToEnd({ behavior: props.behavior });
}
</script>

<template>
    <Button
        data-part="message-scroller-button"
        :data-direction="direction"
        :data-active="active ? 'true' : 'false'"
        :variant="variant"
        :size="size"
        :inert="!active"
        :tabindex="active ? undefined : -1"
        :class="cn(messageScrollerButtonBase, props.class)"
        @click="onClick"
    >
        <slot>
            <ArrowDown />
            <span class="sr-only">{{ direction === 'end' ? t('stock-message-scroller-button-scroll-to-end') : t('stock-message-scroller-button-scroll-to-start') }}</span>
        </slot>
    </Button>
</template>
