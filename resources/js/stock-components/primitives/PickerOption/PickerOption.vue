<script setup lang="ts">
/**
 * Canonical PickerOption primitive — how one record looks inside a picker: a leading slot (logo,
 * avatar or nothing), the name with the part matching the search in bold, an optional second line,
 * a trailing slot (a badge) and a tick when selected.
 *
 * It owns the layout, the bold match, the tick and the truncation; each entity fills the slots.
 * It is never a table row — that stays DataTable's job — and knows nothing about what the record
 * is. PickerPopover renders it inside its list; `active` is the row the keyboard or pointer is on.
 *
 * Height: 40 px, 48 px with a second line. The name and the second line each stay on one line and
 * end in an ellipsis; the trailing slot never shrinks.
 */
import { computed } from 'vue';
import type { HTMLAttributes, PropType } from 'vue';
import { Check } from 'lucide-vue-next';
import { cn } from '@/stock-components/lib/cn';
import { matchPickerName } from './pickerMatch';

defineOptions({ inheritAttrs: false });

const props = defineProps({
    name: { type: String, required: true },
    /** A second line under the name (an email, a city). */
    secondary: { type: String, default: undefined },
    /** The search text; the part of the name matching it is bold. */
    query: { type: String, default: '' },
    selected: { type: Boolean, default: false },
    /** The row the keyboard is on; looks the same as hover. */
    active: { type: Boolean, default: false },
    class: { type: [String, Array, Object] as PropType<HTMLAttributes['class']>, default: undefined },
});

const segments = computed(() => matchPickerName(props.name, props.query));
</script>

<template>
    <div
        v-bind="$attrs"
        :class="
            cn(
                'flex items-center gap-2.5 px-3 text-sm text-foreground hover:bg-accent',
                secondary ? 'h-12' : 'h-10',
                active && 'bg-accent',
                props.class,
            )
        "
    >
        <slot name="leading" />

        <div class="min-w-0 flex-1">
            <div class="truncate">
                <template v-for="(segment, index) in segments" :key="index">
                    <strong v-if="segment.matched" class="font-semibold">{{ segment.text }}</strong>
                    <template v-else>{{ segment.text }}</template>
                </template>
            </div>
            <div v-if="secondary" class="truncate text-xs text-muted-foreground">{{ secondary }}</div>
        </div>

        <div v-if="$slots.trailing" class="shrink-0">
            <slot name="trailing" />
        </div>

        <Check v-if="selected" aria-hidden="true" class="size-4 shrink-0 text-primary" />
    </div>
</template>
