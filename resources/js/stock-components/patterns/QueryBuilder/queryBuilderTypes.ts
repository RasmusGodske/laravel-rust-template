/**
 * Types of the QueryBuilder pattern. The pattern defines its own: it knows no
 * app model, only fields, conditions and the criteria a person fills in.
 */

/** How a rule joins the one before it (and a group the group before it). */
export type QueryBuilderOperator = 'AND' | 'OR';

/**
 * What a person fills in for a condition, and so which input shows.
 * `text`, `number`, `integer`, `boolean`, `select_option` and `money` have an
 * input built in; the others (`date`, `datetime`, `user`, anything a host adds)
 * are drawn by the host in the `criteria` slot.
 */
export type QueryBuilderCriteriaKind = string;

/** A column a rule can filter on. `type` picks the conditions it offers. */
export interface QueryBuilderField {
    key: string;
    label: string;
    /** `string`, `decimal`, `integer`, `date`, `datetime`, `select`, `boolean`, `money`, or a type the host gives conditions for. */
    type: string;
    /** Heading the field is listed under in the field picker. */
    group?: string;
    /** The choices of a `select` field. */
    options?: QueryBuilderChoice[];
}

export interface QueryBuilderChoice {
    value: string | number;
    label: string;
}

/** One way to compare a field, and the kind of criteria it takes. */
export interface QueryBuilderCondition {
    value: string;
    label: string;
    criteria: QueryBuilderCriteriaKind;
    /**
     * Conditions of one kind whose criteria differ in shape (a date point and a date range)
     * name the shape; moving to a condition with another shape starts the criteria over.
     */
    shape?: string;
}

/** Conditions per field type. A host passes the types it adds or changes. */
export type QueryBuilderConditions = Record<string, QueryBuilderCondition[]>;

/** One rule: `field` `condition` `criteria`. `preOperator` joins it to the rule above. */
export interface QueryBuilderSentence {
    field: string;
    condition: string;
    criteria: unknown;
    preOperator: QueryBuilderOperator;
    /** The type of `field`, kept so a saved rule stays readable without the field list. */
    type: string;
}

/** Rules that belong together. `preOperator` joins the group to the group above. */
export interface QueryBuilderGroup {
    sentences: QueryBuilderSentence[];
    preOperator: QueryBuilderOperator;
}

/** What the `criteria` slot gets for a rule whose input the host draws. */
export interface QueryBuilderCriteriaSlotProps {
    kind: QueryBuilderCriteriaKind;
    condition: string;
    field: QueryBuilderField | null;
    /** The type of the chosen field. */
    fieldType: string | null;
    modelValue: unknown;
    update: (criteria: unknown) => void;
}

/** The value of a money rule. */
export interface QueryBuilderMoney {
    type: 'money';
    amount: number | null;
    currency: string | null;
    currencies: string[] | null;
}
