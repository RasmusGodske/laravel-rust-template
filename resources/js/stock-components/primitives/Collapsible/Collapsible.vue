<script setup lang="ts">
/**
 * Canonical Collapsible primitive — a single ergonomic show/hide region.
 *
 * Wraps reka-ui's Collapsible primitives. ONE ergonomic component: a `title`
 * prop sets the trigger label; a `#trigger` slot overrides the entire trigger
 * row when provided. `v-model:open` via `defineModel` gives two-way binding.
 *
 * Isolated primitive: no `Modules/` imports, semantic tokens only.
 */
import type { HTMLAttributes, PropType } from 'vue';
import { useSlots } from 'vue';
import { Collapsible as SdkCollapsible, CollapsiblePanel, CollapsibleTrigger } from '@ui-sdk/vue/collapsible';
import { ChevronDown } from 'lucide-vue-next';
import { cn } from '@/stock-components/lib/cn';

const props = defineProps({
    /** Default trigger label. Overridden entirely when the `#trigger` slot is provided. */
    title: { type: String, default: undefined },
    /**
     * Uncontrolled initial open state. Use `v-model:open` for controlled mode.
     * When both are provided, `v-model:open` takes precedence (controlled).
     */
    defaultOpen: { type: Boolean, default: false },
    /** Added to the root element. */
    class: { type: [String, Array, Object] as PropType<HTMLAttributes['class']>, default: undefined },
});

// When v-model:open is not bound by the caller, this is `undefined` and the
// section keeps its own state, starting from `defaultOpen`.
const open = defineModel<boolean | undefined>('open', { default: undefined });

const slots = useSlots();
</script>

<template>
    <SdkCollapsible
        :modelValue="open"
        :defaultOpen="props.defaultOpen"
        data-slot="collapsible"
        :class="cn('border border-border rounded-lg bg-card', props.class)"
        @open-change="(isOpen: boolean) => (open = isOpen)"
    >
        <!-- Trigger row -->
        <CollapsibleTrigger
            data-slot="collapsible-trigger"
            :class="
                cn(
                    'group flex w-full items-center justify-between px-4 py-4 text-sm font-medium text-foreground',
                    'transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
                    'disabled:pointer-events-none disabled:opacity-50',
                )
            "
            v-slot="{ state }"
        >
            <!-- #trigger slot overrides the title row entirely -->
            <slot v-if="slots.trigger" name="trigger" />
            <span v-else>{{ title }}</span>

            <ChevronDown
                aria-hidden="true"
                :class="cn('size-4 shrink-0 text-muted-foreground transition-transform duration-200', state.open && 'rotate-180')"
            />
        </CollapsibleTrigger>

        <!-- Content panel — unmounts when closed -->
        <CollapsiblePanel
            class="overflow-hidden text-sm data-[closed]:animate-accordion-up data-[open]:animate-accordion-down"
            style="--reka-accordion-content-height: var(--collapsible-panel-height)"
        >
            <div class="px-4 pb-4">
                <slot />
            </div>
        </CollapsiblePanel>
    </SdkCollapsible>
</template>
