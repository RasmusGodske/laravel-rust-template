/**
 * SelectFilter-specific styling (the radio indicator). The shared popover
 * body/list/row strings are reused from MultiSelectFilter's styles file.
 * Semantic tokens only.
 */

/** Radio ring. */
export const filterRadioBase = 'size-4 shrink-0 rounded-full border-2 flex items-center justify-center transition-colors';

/** Unselected ring. */
export const filterRadioOff = 'border-input';

/** Selected ring. */
export const filterRadioOn = 'border-primary';

/** Filled dot inside a selected ring. */
export const filterRadioDot = 'size-2 rounded-full bg-primary';

/** Selected row's label emphasis. */
export const filterRowSelectedLabel = 'text-primary font-medium';
