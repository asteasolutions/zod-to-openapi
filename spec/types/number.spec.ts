import { z } from 'zod';
import { expectSchema } from '../lib/helpers';

describe('number', () => {
  it('generates OpenAPI schema for a simple number type', () => {
    expectSchema([z.number().openapi('SimpleNumber')], {
      SimpleNumber: { type: 'number' },
    });
  });

  it('generates OpenAPI schema for a simple integer type', () => {
    expectSchema([z.number().int().openapi('SimpleInteger')], {
      SimpleInteger: { type: 'integer' },
    });
  });

  it('supports number literals', () => {
    expectSchema([z.literal(42).openapi('Literal')], {
      Literal: { type: 'number', enum: [42] },
    });
  });

  it('supports minimum in open api 3.0.0', () => {
    expectSchema([z.number().int().gte(0).openapi('SimpleInteger')], {
      SimpleInteger: { type: 'integer', minimum: 0 },
    });
  });

  it('supports exclusive minimum in open api 3.0.0', () => {
    expectSchema([z.number().int().gt(0).openapi('SimpleInteger')], {
      SimpleInteger: {
        type: 'integer',
        minimum: 0,
        exclusiveMinimum: true,
      },
    });
  });

  it('supports maximum in open api 3.0.0', () => {
    expectSchema([z.number().int().lte(0).openapi('SimpleInteger')], {
      SimpleInteger: { type: 'integer', maximum: 0 },
    });
  });

  it('supports exclusive maximum in open api 3.0.0', () => {
    expectSchema([z.number().int().lt(0).openapi('SimpleInteger')], {
      SimpleInteger: {
        type: 'integer',
        maximum: 0,
        exclusiveMaximum: true,
      },
    });
  });

  it('supports minimum in open api 3.1.0', () => {
    expectSchema(
      [z.number().int().gte(0).openapi('SimpleInteger')],
      {
        SimpleInteger: { type: 'integer', minimum: 0 },
      },
      { version: '3.1.0' }
    );
  });

  it('supports exclusive minimum in open api 3.1.0', () => {
    expectSchema(
      [z.number().int().gt(0).openapi('SimpleInteger')],
      {
        SimpleInteger: { type: 'integer', exclusiveMinimum: 0 } as never,
      },
      { version: '3.1.0' }
    );
  });

  it('supports maximum in open api 3.1.0', () => {
    expectSchema(
      [z.number().int().lte(0).openapi('SimpleInteger')],
      {
        SimpleInteger: { type: 'integer', maximum: 0 },
      },
      { version: '3.1.0' }
    );
  });

  it('supports exclusive maximum in open api 3.1.0', () => {
    expectSchema(
      [z.number().int().lt(0).openapi('SimpleInteger')],
      {
        SimpleInteger: { type: 'integer', exclusiveMaximum: 0 } as never,
      },
      { version: '3.1.0' }
    );
  });

  it.each([
    [z.number().positive().min(10), { minimum: 10 }],
    [z.number().min(10).positive(), { minimum: 10 }],
    [z.number().min(5).min(3), { minimum: 5 }],
    [z.number().min(5).gt(5), { minimum: 5, exclusiveMinimum: true }],
    [z.number().lt(100).max(50), { maximum: 50 }],
    [z.number().max(50).lt(100), { maximum: 50 }],
    [z.number().lt(50).max(50), { maximum: 50, exclusiveMaximum: true }],
  ])('uses the strictest bound in open api 3.0.0 (%#)', (schema, bounds) => {
    expectSchema([schema.openapi('Number')], {
      Number: { type: 'number', ...bounds },
    });
  });

  it.each([
    [z.number().positive().min(10), { minimum: 10 }],
    [z.number().min(5).min(3), { minimum: 5 }],
    [z.number().min(5).gt(5), { exclusiveMinimum: 5 }],
    [z.number().lt(100).max(50), { maximum: 50 }],
    [z.number().max(40).max(50), { maximum: 40 }],
  ])('uses the strictest bound in open api 3.1.0 (%#)', (schema, bounds) => {
    expectSchema(
      [schema.openapi('Number')],
      { Number: { type: 'number', ...bounds } as never },
      { version: '3.1.0' }
    );
  });
});
