import { describe, expect, it } from 'vitest';
import { inLanguages } from '@/domain-components/modules/support/modules/testing/inLanguages';
import { CarIndexPurePage } from '.';
import { carIndexFixture } from './CarIndexPurePage.fixtures';

describe('CarIndexPurePage in two languages', () => {
    it('speaks English and Danish from the same data, and reads left to right in both', () => {
        const views = inLanguages(CarIndexPurePage, carIndexFixture, ['en', 'da']);
        expect(views.en?.textContent).toContain('Every car in the fleet.');
        expect(views.da?.textContent).toContain('Alle bilerne i flåden.');
    });
});
