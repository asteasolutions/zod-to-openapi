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

  it.each(['3.0.0', '3.1.0', '3.2.0'] as const)(
    'preserves multipleOf alongside number bounds in OpenAPI %s',
    version => {
      const price = z.number().min(0).multipleOf(0.01).openapi('Price');
      const count = z.number().int().step(5).max(100).openapi('Count');

      expectSchema(
        [price, count],
        {
          Price: { type: 'number', minimum: 0, multipleOf: 0.01 },
          Count: { type: 'integer', maximum: 100, multipleOf: 5 },
        },
        { version }
      );
    }
  );

  it('keeps every divisor when multipleOf checks are chained', () => {
    const schema = z.number().multipleOf(2).multipleOf(3).openapi('Batch');

    expectSchema([schema], {
      Batch: { type: 'number', allOf: [{ multipleOf: 2 }, { multipleOf: 3 }] },
    });
  });

  it('emits only positive finite divisors', () => {
    expectSchema(
      [
        z.number().multipleOf(-2).openapi('Even'),
        z.number().multipleOf(0).openapi('Zero'),
        z.number().multipleOf(Infinity).openapi('Infinite'),
      ],
      {
        Even: { type: 'number', multipleOf: 2 },
        Zero: { type: 'number' },
        Infinite: { type: 'number' },
      }
    );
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
});
