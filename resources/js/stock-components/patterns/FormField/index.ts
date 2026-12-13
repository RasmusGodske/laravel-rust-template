export { default as FormField } from './FormField.vue';

/**
 * Re-export the inject contract so controls and typed consumers have a single
 * import surface for the FormField provide/inject wiring.
 *
 * @public
 */
export { FormFieldKey, useFormFieldContext, type FormFieldContext } from '@/stock-components/lib/useFormField';
