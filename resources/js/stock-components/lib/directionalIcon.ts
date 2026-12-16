/**
 * The class of an icon that points a way along the reading direction (previous, next, forward, expand): it turns over for a
 * right-to-left language, where the page reads the other way round. The environment's container sets `dir`, and Tailwind's `rtl:`
 * variant follows it. Icons that are not directional (a plus, a cross, a magnifier) and numbers, charts and phone numbers never flip.
 */
export const directionalIcon = 'rtl:-scale-x-100';
