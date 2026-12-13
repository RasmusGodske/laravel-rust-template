/**
 * Card styling contract — our own class strings, framework-neutral.
 *
 */
export type CardPadding = 'none' | 'default' | 'spacious';

export const cardBase = 'bg-card rounded-lg shadow-sm border border-border';

export const cardPaddingClasses: Record<CardPadding, string> = {
    none: 'p-0',
    default: 'p-4',
    spacious: 'p-6',
};

// Header strip (rendered only when a title/#header/#header-actions is present):
// a muted bar capping the card, title left, actions right. `min-h-11` (44px)
// + `items-center` keeps the bar a consistent height regardless of content
// (text-only title vs. a badge/icon or an action button) — `py-1.5` is
// breathing room for content taller than 44px, not the height driver.
export const cardHeaderClass = 'flex items-center justify-between gap-3 border-b border-border bg-muted px-4 py-1.5 min-h-11';
export const cardHeaderTitleClass = 'text-sm font-medium text-foreground'; // h3_card typography
export const cardHeaderActionsClass = 'flex flex-none items-center gap-2';

// Collapsible capability — header strip becomes a two-target disclosure:
// the title/#header cluster is the SOLE toggle (flex-1), #header-actions
// stay separate sibling buttons, a purely decorative chevron sits far right
// (not a control — see Card.vue). `group` on the root lets the chevron read
// the root's reka `data-state`.
export const cardCollapsibleRootClass = 'overflow-hidden group';
// h3 wrapper (title case only) — carries the flex-1 sizing so the toggle
// button fills the header row's slack; APG accordion pattern is
// heading-wraps-button, not button-wraps-heading.
export const cardHeaderTriggerWrapperClass = 'flex-1';
export const cardHeaderTriggerClass =
    'flex w-full flex-1 items-center gap-3 text-left rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2';
export const cardHeaderRightGroupClass = 'flex flex-none items-center gap-2';
export const cardHeaderChevronIconClass =
    'size-4 shrink-0 text-muted-foreground transition-transform duration-200 group-data-[state=open]:rotate-180';
// Body panel — same height-animation mechanism as the Collapsible primitive.
export const cardCollapsibleContentClass = 'overflow-hidden data-[state=closed]:animate-accordion-up data-[state=open]:animate-accordion-down';
