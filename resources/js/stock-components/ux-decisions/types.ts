import type { Screen, uxDecisions } from './uxDecisions';

type List = typeof uxDecisions;

/** `<question>.<situation>` of every UX decision on the list. */
export type UxDecisionKey = {
    [Question in keyof List & string]: `${Question}.${keyof List[Question]['situations'] & string}`;
}[keyof List & string];

/**
 * The situations whose answer, on some screen, is one of `Answer`: what a shared component that IS that answer accepts as its
 * `uxDecision`. When an answer on the list changes, a component that is no longer the answer fails to compile where it is used.
 */
export type SituationsAnsweredBy<Answer extends string> = {
    [Question in keyof List & string]: {
        [Situation in keyof List[Question]['situations'] & string]: List[Question]['situations'][Situation] extends {
            answers: infer Answers;
        }
            ? Answer extends Answers[keyof Answers & Screen]
                ? `${Question}.${Situation}`
                : never
            : never;
    }[keyof List[Question]['situations'] & string];
}[keyof List & string];
