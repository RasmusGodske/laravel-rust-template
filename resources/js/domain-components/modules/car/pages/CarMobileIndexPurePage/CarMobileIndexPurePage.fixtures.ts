import type { CarMobileIndex } from '../../generated/pages';

export const carMobileIndexFixture: CarMobileIndex = {
    breadcrumbs: [{ label: 'Cars', href: null }],
    cars: [
        { id: '0191e0d0-0000-7000-8000-000000000001', name: 'Estate', make: 'Volvo', model_year: 1998 },
        { id: '0191e0d0-0000-7000-8000-000000000002', name: 'Beetle', make: 'Volkswagen', model_year: 1969 },
    ],
};

export const carMobileIndexEmptyFixture: CarMobileIndex = { ...carMobileIndexFixture, cars: [] };
