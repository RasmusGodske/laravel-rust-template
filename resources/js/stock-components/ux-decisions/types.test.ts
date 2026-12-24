import { describe, expect, it } from 'vitest';
import { screens, uxDecisions } from './uxDecisions';
import type { SituationsAnsweredBy, UxDecisionKey } from './types';

// The type checks below are made by `vue-tsc`: a line marked `@ts-expect-error` fails the build when it is NOT an error.
const confirms: SituationsAnsweredBy<'confirmation-dialog'> = 'action-confirmation.only-itself';
// @ts-expect-error a table of rows is not the answer of a confirmation
const wrong: SituationsAnsweredBy<'confirmation-dialog'> = 'collection-display.can-grow';
// @ts-expect-error a key that is not on the list
const unknown: UxDecisionKey = 'collection-display.nothing';
// @ts-expect-error a situation with an answer missing for one screen does not compile
const missingScreen: import('./uxDecisions').UxSituation = { when: 'x', answers: { wide: 'a' } };

describe('the list of UX decisions', () => {
    it('has an answer for every screen in every situation, and a description of every question', () => {
        for (const question of Object.values(uxDecisions)) {
            expect(question.decides.length).toBeGreaterThan(0);
            expect(question.covers.length).toBeGreaterThan(0);
            expect(question.doesNotCover.length).toBeGreaterThan(0);
            for (const situation of Object.values(question.situations)) {
                for (const screen of screens) expect(situation.answers[screen].length).toBeGreaterThan(0);
            }
        }
        expect([confirms, wrong, unknown, missingScreen]).toHaveLength(4);
    });
});
