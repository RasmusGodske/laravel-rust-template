<script lang="ts" setup>
/**
 * Canonical ReactionChip — the chip for ONE reaction on a `ChatMessage`
 * bubble. Owns everything about the chip except the glyph:
 * resolves `emoji` (an opaque key — see `reactions.md`) through the injected
 * `useReactionEmojis` resolver, renders the count, the chip surface
 * (size/radius/tokens), the `role="img"` + `aria-label` (from the resolved
 * glyph's `label`), and the toggle click — `@react { emoji }`. The resolved
 * glyph itself is a pure, non-interactive leaf; `ReactionChip` is the only
 * interactive part of the chip.
 *
 * Co-located with `ChatMessage` (`patterns/ChatMessage/ReactionChip.vue`) —
 * part of its port, not a separate catalog entry. Placed, one per
 * `ChatMessage`'s `:reactions` entry, into `Bubble`'s `BubbleReactions` slot.
 *
 */
import { computed } from 'vue';
import type { HTMLAttributes } from 'vue';
import { cn } from '@/stock-components/lib/cn';
import { useReactionEmojis } from '@/stock-components/lib/reactions';
import { reactionChipGlyphBase, reactionChipVariants } from './chat-message.styles';

interface Props {
    /** The opaque reaction key — resolved to a glyph via the injected resolver, never rendered directly. */
    emoji: string;
    count: number;
    reactedByMe?: boolean;
    class?: HTMLAttributes['class'];
}

const props = withDefaults(defineProps<Props>(), {
    reactedByMe: false,
});

const emit = defineEmits<{
    react: [payload: { emoji: string }];
}>();

const { resolve } = useReactionEmojis();
const glyph = computed(() => resolve(props.emoji));

function handleClick(): void {
    emit('react', { emoji: props.emoji });
}
</script>

<template>
    <button
        type="button"
        :class="cn(reactionChipVariants({ reactedByMe }), props.class)"
        :aria-pressed="reactedByMe"
        :data-reacted="reactedByMe"
        @click="handleClick"
    >
        <span v-if="glyph.kind === 'text'" role="img" :aria-label="glyph.label" :class="reactionChipGlyphBase">{{ glyph.value }}</span>
        <component :is="glyph.component" v-else role="img" :aria-label="glyph.label" :class="cn(reactionChipGlyphBase, 'size-3.5')" />
        <span>{{ count }}</span>
    </button>
</template>
