import { z } from 'zod';
import { expectSchema } from '../lib/helpers';

describe('tuple', () => {
  it('supports tuples in 3.0.0', () => {
    expectSchema(
      [z.tuple([z.string(), z.number(), z.boolean()]).openapi('Test')],
      {
        Test: {
          type: 'array',
          items: {
            anyOf: [
              { type: 'string' },
              { type: 'number' },
              { type: 'boolean' },
            ],
          },
          minItems: 3,
          maxItems: 3,
        },
      },
      { version: '3.0.0' }
    );
  });

  it('supports tuples in 3.1.0', () => {
    expectSchema(
      [z.tuple([z.string(), z.number(), z.boolean()]).openapi('Test')],
      {
        Test: {
          type: 'array',
          prefixItems: [
            { type: 'string' },
            { type: 'number' },
            { type: 'boolean' },
          ],
          minItems: 3,
          maxItems: 3,
        },
      },
      { version: '3.1.0' }
    );
  });

  it('supports nullable enums in tuples in 3.0.0', () => {
    expectSchema(
      [z.tuple([z.enum(['a', 'b']).nullable()]).openapi('Test')],
      {
        Test: {
          type: 'array',
          items: {
            type: 'string',
            nullable: true,
            enum: ['a', 'b', null],
          },
          minItems: 1,
          maxItems: 1,
        },
      },
      { version: '3.0.0' }
    );
  });

  it('supports objects with nullable enums in tuples in 3.0.0', () => {
    expectSchema(
      [
        z
          .tuple([
            z.object({ value: z.enum(['a', 'b']).nullable().optional() }),
          ])
          .openapi('Test'),
      ],
      {
        Test: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              value: {
                type: 'string',
                nullable: true,
                enum: ['a', 'b', null],
              },
            },
          },
          minItems: 1,
          maxItems: 1,
        },
      },
      { version: '3.0.0' }
    );
  });

  it('supports tuples of the same single type', () => {
    expectSchema([z.tuple([z.string(), z.string()]).openapi('Test')], {
      Test: {
        type: 'array',
        items: {
          type: 'string',
        },
        minItems: 2,
        maxItems: 2,
      },
    });
  });

  it('supports tuples of duplicate types in 3.0.0', () => {
    expectSchema(
      [z.tuple([z.string(), z.number(), z.string()]).openapi('Test')],
      {
        Test: {
          type: 'array',
          items: {
            anyOf: [{ type: 'string' }, { type: 'number' }],
          },
          minItems: 3,
          maxItems: 3,
        },
      }
    );
  });

  it('supports tuples of duplicate types in 3.1.0', () => {
    expectSchema(
      [z.tuple([z.string(), z.number(), z.string()]).openapi('Test')],
      {
        Test: {
          type: 'array',
          prefixItems: [
            { type: 'string' },
            { type: 'number' },
            { type: 'string' },
          ],
          minItems: 3,
          maxItems: 3,
        },
      },
      { version: '3.1.0' }
    );
  });

  it('supports tuples of referenced schemas', () => {
    const stringSchema = z.string().openapi('String');

    const testSchema = z
      .tuple([stringSchema, z.number(), z.string()])
      .openapi('Test');

    expectSchema([stringSchema, testSchema], {
      String: {
        type: 'string',
      },
      Test: {
        type: 'array',
        items: {
          anyOf: [
            { $ref: '#/components/schemas/String' },
            { type: 'number' },
            { type: 'string' },
          ],
        },
        minItems: 3,
        maxItems: 3,
      },
    });
  });

  it('can automatically register tuple items', () => {
    const schema = z
      .tuple([z.string().openapi('StringId'), z.number().openapi('NumberId')])
      .openapi('Tuple');

    expectSchema([schema], {
      StringId: {
        type: 'string',
      },

      NumberId: {
        type: 'number',
      },

      Tuple: {
        type: 'array',

        items: {
          anyOf: [
            { $ref: '#/components/schemas/StringId' },
            { $ref: '#/components/schemas/NumberId' },
          ],
        },
        maxItems: 2,
        minItems: 2,
      },
    });
  });

  describe('rest items', () => {
    it('includes the rest type without capping the length in 3.0', () => {
      const row = z.tuple([z.string()]).rest(z.number());

      expectSchema([row.openapi('Row')], {
        Row: {
          type: 'array',
          items: { anyOf: [{ type: 'string' }, { type: 'number' }] },
          minItems: 1,
        },
      });
    });

    it('deduplicates the rest type and allows an optional prefix in 3.0', () => {
      const row = z.tuple([z.string().optional()]).rest(z.string());

      expectSchema([row.openapi('Row')], {
        Row: { type: 'array', items: { type: 'string' } },
      });
    });

    it.each(['3.1.0', '3.2.0'] as const)(
      'registers the rest schema separately from the prefix in %s',
      version => {
        const row = z.tuple([z.string()]).rest(z.number().openapi('Score'));

        expectSchema(
          [row.openapi('Row')],
          {
            Score: { type: 'number' },
            Row: {
              type: 'array',
              prefixItems: [{ type: 'string' }],
              items: { $ref: '#/components/schemas/Score' },
              minItems: 1,
            },
          },
          { version }
        );
      }
    );

    it.each(['3.0.0', '3.1.0', '3.2.0'] as const)(
      'maps an empty prefix to just the rest items in %s',
      version => {
        const row = z.tuple([]).rest(z.number());

        expectSchema(
          [row.openapi('Row')],
          { Row: { type: 'array', items: { type: 'number' } } },
          { version }
        );
      }
    );

    it('allows an optional prefix in 3.1', () => {
      const row = z.tuple([z.string(), z.string().optional()]).rest(z.number());

      expectSchema(
        [row.openapi('Row')],
        {
          Row: {
            type: 'array',
            prefixItems: [{ type: 'string' }, { type: 'string' }],
            items: { type: 'number' },
            minItems: 1,
          },
        },
        { version: '3.1.0' }
      );
    });

    it('supports nullable tuples with rest items in 3.0', () => {
      const row = z.tuple([z.string()]).rest(z.number()).nullable();

      expectSchema([row.openapi('Row')], {
        Row: {
          type: 'array',
          nullable: true,
          items: { anyOf: [{ type: 'string' }, { type: 'number' }] },
          minItems: 1,
        },
      });
    });

    it('supports nullable tuples with rest items in 3.1', () => {
      const row = z.tuple([z.string()]).rest(z.number()).nullable();

      expectSchema(
        [row.openapi('Row')],
        {
          Row: {
            type: ['array', 'null'],
            prefixItems: [{ type: 'string' }],
            items: { type: 'number' },
            minItems: 1,
          },
        },
        { version: '3.1.0' }
      );
    });
  });

  describe('optional items', () => {
    it('lowers minItems for trailing optional items in 3.0', () => {
      const pair = z.tuple([z.string(), z.number().optional()]);

      expectSchema([pair.openapi('Pair')], {
        Pair: {
          type: 'array',
          items: { anyOf: [{ type: 'string' }, { type: 'number' }] },
          minItems: 1,
          maxItems: 2,
        },
      });
    });

    it('lowers minItems for trailing optional items in 3.1', () => {
      const pair = z.tuple([z.string(), z.number().optional()]);

      expectSchema(
        [pair.openapi('Pair')],
        {
          Pair: {
            type: 'array',
            prefixItems: [{ type: 'string' }, { type: 'number' }],
            minItems: 1,
            maxItems: 2,
          },
        },
        { version: '3.1.0' }
      );
    });

    it('keeps an optional item that precedes a required one in minItems', () => {
      const row = z
        .tuple([z.string().optional(), z.number()])
        .rest(z.boolean());

      expectSchema(
        [row.openapi('Row')],
        {
          Row: {
            type: 'array',
            prefixItems: [{ type: 'string' }, { type: 'number' }],
            items: { type: 'boolean' },
            minItems: 2,
          },
        },
        { version: '3.1.0' }
      );
    });

    it('omits minItems when every item is optional', () => {
      const pair = z.tuple([z.string().optional(), z.number().optional()]);

      expectSchema([pair.openapi('Pair')], {
        Pair: {
          type: 'array',
          items: { anyOf: [{ type: 'string' }, { type: 'number' }] },
          maxItems: 2,
        },
      });
    });
  });

  describe('nullable', () => {
    it('supports tuples with nullable in 3.0.0', () => {
      expectSchema(
        [z.tuple([z.string().nullable(), z.string()]).openapi('Test')],
        {
          Test: {
            type: 'array',
            items: {
              anyOf: [{ type: 'string', nullable: true }, { type: 'string' }],
            },
            minItems: 2,
            maxItems: 2,
          },
        },
        { version: '3.0.0' }
      );
    });

    it('supports tuples with nullable in 3.1.0', () => {
      expectSchema(
        [
          z
            .tuple([z.string().nullable(), z.number().nullable()])
            .openapi('Test'),
        ],
        {
          Test: {
            type: 'array',
            prefixItems: [
              { type: ['string', 'null'] },
              { type: ['number', 'null'] },
            ],
            minItems: 2,
            maxItems: 2,
          },
        },
        { version: '3.1.0' }
      );
    });

    it('supports nullable tuples in 3.0.0', () => {
      expectSchema(
        [z.tuple([z.string(), z.number()]).nullable().openapi('Test')],
        {
          Test: {
            type: 'array',
            items: {
              anyOf: [{ type: 'string' }, { type: 'number' }],
            },
            minItems: 2,
            maxItems: 2,
            nullable: true,
          },
        },
        { version: '3.0.0' }
      );
    });

    it('supports nullable tuples in 3.1.0', () => {
      expectSchema(
        [z.tuple([z.string(), z.number()]).nullable().openapi('Test')],
        {
          Test: {
            type: ['array', 'null'],
            prefixItems: [{ type: 'string' }, { type: 'number' }],
            minItems: 2,
            maxItems: 2,
          },
        },
        { version: '3.1.0' }
      );
    });
  });
});
