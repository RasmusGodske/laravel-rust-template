import type { CarIndex } from '../../generated/pages';

export const carIndexFixture: CarIndex = {
    breadcrumbs: [{ label: 'Cars', href: null }],
    create_check: { refusal: null },
    cars: [
        { id: '0191e0d0-0000-7000-8000-000000000001', name: 'Estate', make: 'Volvo', model_year: 1998 },
        { id: '0191e0d0-0000-7000-8000-000000000002', name: 'Beetle', make: 'Volkswagen', model_year: 1969 },
    ],
};

export const carIndexEmptyFixture: CarIndex = { ...carIndexFixture, cars: [] };
export const carIndexReadOnlyFixture: CarIndex = {
    ...carIndexFixture,
    create_check: { refusal: { reason_key: 'car.locked', message: 'Cars cannot be created.' } },
};
