import type { Component } from 'vue';
import type { MenuItemIntent } from './menuStyles';

/**
 * Descriptor for one item in a flat, auto-rendered menu — the Level-1 API
 * shape (canonical-component-api.md: "the common case costs one prop").
 *
 * Single home for this shape, so a second descriptor-driven preset consumes it
 * from here rather than declaring a near-identical interface of its own.
 *
 * Today `ActionMenu` is its only consumer. ContextMenu once had an `:items`
 * prop that shared it; that prop was removed for having no consumer of its own
 * (the one real caller needed a per-item test id and a separator, neither of
 * which a flat descriptor list can express, so it composes with slots instead).
 * The shape is kept here rather than folded back into ActionMenu because it is
 * genuinely the vocabulary's, not one preset's.
 */
export interface MenuItemDescriptor {
    /** Visible label rendered inside the menu item. */
    label: string;
    /** Optional icon component rendered before the label. */
    icon?: Component;
    /** Called when the item is selected (click or keyboard Enter/Space). */
    onSelect: () => void;
    /** Visual intent. 'destructive' renders the item in the destructive color. Default 'default'. */
    intent?: MenuItemIntent;
    /** Whether the item is disabled. */
    disabled?: boolean;
}
