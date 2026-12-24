<script setup lang="ts">
/**
 * FormPanel — the card a form page holds: the fields, one primary button at the foot, and nothing else.
 *
 * It is the body of a form page (under IndexFrame, which names the page). Closest existing component: FormField, which is one
 * field; FormPanel is the card the fields sit in and the one place the form's own button is, so no page draws a card and a
 * button row by hand. There is no Cancel: the trail above the page is the way out.
 *
 * - default: the fields (FormField with its control), one under the other.
 * - `submitLabel` (required): what the button says ("Save", "Invite a user").
 * - `submittable` (default true): false shows the fields without a button, for a form the person may read and not send.
 * - `processing`: the button shows it is busy and cannot be pressed twice (every action answers).
 * - emits `submit` when the form is sent (Enter in a field, or the button).
 * - `#after` optional: a short line under the button (what happens next).
 */
import { Button } from '@/stock-components/primitives/Button';

defineProps({
    submitLabel: { type: String, required: true },
    processing: { type: Boolean, default: false },
    submittable: { type: Boolean, default: true },
});

defineEmits<{ submit: [] }>();
</script>

<template>
    <form class="flex max-w-xl flex-col gap-5 rounded-lg border border-border bg-card p-6" @submit.prevent="$emit('submit')">
        <slot />
        <div v-if="submittable" class="flex flex-col gap-2">
            <div>
                <Button type="submit" :loading="processing">{{ submitLabel }}</Button>
            </div>
            <p v-if="$slots.after" class="text-sm text-muted-foreground"><slot name="after" /></p>
        </div>
    </form>
</template>
