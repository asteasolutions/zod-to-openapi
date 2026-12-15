import { z } from 'zod';
import { expectSchema } from '../lib/helpers';

describe('union', () => {
  it('supports union types', () => {
    expectSchema([z.string().or(z.number()).openapi('Test')], {
      Test: {
        anyOf: [{ type: 'string' }, { type: 'number' }],
      },
    });

    expectSchema(
      [z.string().or(z.number()).or(z.array(z.string())).openapi('Test')],
      {
        Test: {
          anyOf: [
            { type: 'string' },
            { type: 'number' },
            { type: 'array', items: { type: 'string' } },
          ],
        },
      }
    );
  });

  it('can automatically register union items', () => {
    const schema = z
      .union([z.string().openapi('StringId'), z.number().openapi('NumberId')])
      .openapi('Union');

    expectSchema([schema], {
      StringId: {
        type: 'string',
      },

      NumberId: {
        type: 'number',
      },

      Union: {
        anyOf: [
          { $ref: '#/components/schemas/StringId' },
          { $ref: '#/components/schemas/NumberId' },
        ],
      },
    });
  });

  it('supports nullable union types', () => {
    expectSchema([z.string().or(z.number()).nullable().openapi('Test')], {
      Test: {
        anyOf: [
          { type: 'string' },
          { type: 'number' },
          { type: 'string', nullable: true, enum: [null] },
        ],
      },
    });
  });

  it('supports nullable union types in 3.1.0', () => {
    expectSchema(
      [z.string().or(z.number()).nullable().openapi('Test')],
      {
        Test: {
          anyOf: [{ type: 'string' }, { type: 'number' }, { type: 'null' }],
        },
      },
      { version: '3.1.0' }
    );
  });

  it('supports inner nullable union types', () => {
    // adding to .nullable() for the recursive check
    const test = z
      .union([z.string(), z.number().nullable().nullable()])
      .openapi('Test');

    expectSchema([test], {
      Test: {
        anyOf: [
          { type: 'string' },
          { type: 'number' },
          { type: 'string', nullable: true, enum: [null] },
        ],
      },
    });
  });

  it('supports inner nullable union types in 3.1.-', () => {
    // adding to .nullable() for the recursive check
    const test = z
      .union([z.string(), z.number().nullable().nullable()])
      .openapi('Test');

    expectSchema(
      [test],
      {
        Test: {
          anyOf: [{ type: 'string' }, { type: 'number' }, { type: 'null' }],
        },
      },
      { version: '3.1.0' }
    );
  });

  describe('xor', () => {
    it('uses oneOf for registered options', () => {
      const text = z.string().openapi('Text');
      const email = z.email().openapi('Email');

      expectSchema(
        [z.xor([text, email]).openapi('Test')],
        {
          Text: { type: 'string' },
          Email: { type: 'string', format: 'email' },
          Test: {
            oneOf: [
              { $ref: '#/components/schemas/Text' },
              { $ref: '#/components/schemas/Email' },
            ],
          },
        },
        { version: '3.1.0' }
      );
    });

    it('preserves an exclusive union inside a regular union', () => {
      const xor = z.xor([z.string(), z.string().min(3)]);

      expectSchema([xor.or(z.number()).openapi('Test')], {
        Test: {
          anyOf: [
            { oneOf: [{ type: 'string' }, { type: 'string', minLength: 3 }] },
            { type: 'number' },
          ],
        },
      });
    });

    it('counts a nested union as one option', () => {
      const union = z.union([z.string(), z.string().min(3)]);

      expectSchema(
        [z.xor([union, z.number()]).openapi('Test')],
        {
          Test: {
            oneOf: [
              { anyOf: [{ type: 'string' }, { type: 'string', minLength: 3 }] },
              { type: 'number' },
            ],
          },
        },
        { unionPreferredType: 'anyOf' }
      );
    });

    it('keeps an outer nullable wrapper separate from the xor options', () => {
      const inner = z.xor([z.string().nullable(), z.number()]);
      const outer = z
        .xor([z.string().nullable(), z.number().nullable()])
        .nullable();

      expectSchema(
        [inner.openapi('Inner'), outer.openapi('Outer')],
        {
          Inner: {
            oneOf: [{ type: ['string', 'null'] }, { type: 'number' }],
          },
          Outer: {
            anyOf: [
              {
                oneOf: [
                  { type: ['string', 'null'] },
                  { type: ['number', 'null'] },
                ],
              },
              { type: 'null' },
            ],
          },
        },
        { version: '3.1.0' }
      );
    });
  });

  describe('unionPreferredType', () => {
    it('supports changing default union type to usage of oneOf', () => {
      const union1 = z.union([z.string(), z.number()]).openapi('Union1');
      const union2 = z.union([z.string(), z.boolean()]).openapi('Union2');

      expectSchema(
        [union1, union2],
        {
          Union1: {
            oneOf: [{ type: 'string' }, { type: 'number' }],
          },
          Union2: {
            oneOf: [{ type: 'string' }, { type: 'boolean' }],
          },
        },
        { unionPreferredType: 'oneOf' }
      );
    });

    it('supports overriding default oneOf for union to anyOf', () => {
      const union1 = z
        .union([z.string(), z.number()])
        .openapi(
          'Union1',
          { description: 'Some union' },
          { unionPreferredType: 'anyOf' }
        );
      const union2 = z.union([z.string(), z.boolean()]).openapi('Union2');

      expectSchema(
        [union1, union2],
        {
          Union1: {
            anyOf: [{ type: 'string' }, { type: 'number' }],
            description: 'Some union',
          },
          Union2: {
            oneOf: [{ type: 'string' }, { type: 'boolean' }],
          },
        },
        { unionPreferredType: 'oneOf' }
      );
    });

    it('supports overriding default anyOf for union to oneOf', () => {
      const union1 = z
        .union([z.string(), z.number()])
        .openapi(
          'Union1',
          { description: 'Some union' },
          { unionPreferredType: 'oneOf' }
        );
      const union2 = z.union([z.string(), z.boolean()]).openapi('Union2');

      expectSchema(
        [union1, union2],
        {
          Union1: {
            oneOf: [{ type: 'string' }, { type: 'number' }],
            description: 'Some union',
          },
          Union2: {
            anyOf: [{ type: 'string' }, { type: 'boolean' }],
          },
        },
        { unionPreferredType: 'anyOf' }
      );
    });
  });
});
