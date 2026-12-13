import { render, screen } from '@testing-library/vue';
import { phoneEnvironment } from '@/domain-components/modules/support/modules/testing/componentEnvironment';
import { describe, expect, it } from 'vitest';
import { CarMobileIndexPurePage } from '.';
import { carMobileIndexEmptyFixture, carMobileIndexFixture } from './CarMobileIndexPurePage.fixtures';

describe('CarMobileIndexPurePage', () => {
    it('lists the cars on a phone', () => {
        render(CarMobileIndexPurePage, {
            props: { ...carMobileIndexFixture, componentEnvironment: phoneEnvironment() },
        });
        expect(screen.getByText('Estate')).toBeTruthy();
        expect(screen.getByText('Volkswagen, 1969')).toBeTruthy();
    });

    it('says when there are none', () => {
        render(CarMobileIndexPurePage, {
            props: { ...carMobileIndexEmptyFixture, componentEnvironment: phoneEnvironment() },
        });
        expect(screen.getByText('No cars yet')).toBeTruthy();
    });
});
