import { z } from 'zod';
import { OpenApiGeneratorV3, OpenAPIRegistry } from '../../src';
import { createSchemas, expectSchema } from '../lib/helpers';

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
        anyOf: [{ type: 'string' }, { type: 'number' }, { nullable: true }],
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
        anyOf: [{ type: 'string' }, { type: 'number' }, { nullable: true }],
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

  describe('nested unions', () => {
    it.each(['3.0.0', '3.1.0', '3.2.0'] as const)(
      'references explicitly and automatically registered unions in %s',
      version => {
        const first = z.union([z.string(), z.number()]).openapi('First');
        const second = z.union([z.boolean(), z.date()]).meta({ id: 'Second' });
        const outer = z.union([first, second]).openapi('Outer');

        for (const definitions of [[outer], [first, second, outer]]) {
          expectSchema(
            definitions,
            {
              First: { anyOf: [{ type: 'string' }, { type: 'number' }] },
              Second: {
                anyOf: [
                  { type: 'boolean' },
                  { type: 'string', format: 'date-time' },
                ],
              },
              Outer: {
                anyOf: [
                  { $ref: '#/components/schemas/First' },
                  { $ref: '#/components/schemas/Second' },
                ],
              },
            },
            { version }
          );
        }
      }
    );

    it('references unions registered through OpenAPIRegistry', () => {
      const registry = new OpenAPIRegistry();
      const inner = registry.register('Inner', z.string().or(z.number()));
      registry.register('Outer', z.union([inner, z.boolean()]));

      const { components } = new OpenApiGeneratorV3(
        registry.definitions
      ).generateComponents();
      expect(components?.schemas?.['Outer']).toEqual({
        anyOf: [{ $ref: '#/components/schemas/Inner' }, { type: 'boolean' }],
      });
    });

    it('flattens unnamed unions and keeps the referenced union preference', () => {
      const inner = z
        .union([z.string(), z.number()])
        .openapi('Inner', {}, { unionPreferredType: 'anyOf' });
      const outer = inner
        .or(z.boolean())
        .or(z.array(z.string()))
        .openapi('Outer');

      expectSchema(
        [outer],
        {
          Inner: { anyOf: [{ type: 'string' }, { type: 'number' }] },
          Outer: {
            oneOf: [
              { $ref: '#/components/schemas/Inner' },
              { type: 'boolean' },
              { type: 'array', items: { type: 'string' } },
            ],
          },
        },
        { unionPreferredType: 'oneOf' }
      );
    });

    it.each([
      ['a null option', z.union([z.string(), z.null()])],
      ['a nullable option', z.union([z.string(), z.number().nullable()])],
      ['a nullable wrapper', z.union([z.string(), z.number()]).nullable()],
    ] as const)('avoids a second oneOf match for %s', (_, schema) => {
      const inner = schema.openapi('Inner');
      const outer = z.union([inner, z.boolean()]).openapi('Outer');

      for (const definitions of [[outer], [inner, outer]]) {
        const schemas = createSchemas(definitions, {
          version: '3.1.0',
          unionPreferredType: 'oneOf',
        })?.schemas;
        expect(schemas?.['Inner']).toEqual({
          oneOf: expect.arrayContaining([{ type: 'null' }]),
        });
        expect(schemas?.['Outer']).toEqual({
          oneOf: [{ $ref: '#/components/schemas/Inner' }, { type: 'boolean' }],
        });
      }
    });

    it('keeps null on the outer oneOf for a nullable use of a non-nullable union', () => {
      const inner = z.union([z.string(), z.number()]).openapi('Inner');
      const outer = z.union([inner.nullable(), z.boolean()]).openapi('Outer');

      for (const definitions of [[outer], [inner, outer]]) {
        expectSchema(
          definitions,
          {
            Inner: { oneOf: [{ type: 'string' }, { type: 'number' }] },
            Outer: {
              oneOf: [
                { $ref: '#/components/schemas/Inner' },
                { type: 'boolean' },
                { type: 'null' },
              ],
            },
          },
          { version: '3.1.0', unionPreferredType: 'oneOf' }
        );
      }
    });

    it('still unwraps nullable options that are not unions', () => {
      const text = z.string().nullable().openapi('Text');
      expectSchema([z.union([text, z.number()]).openapi('Outer')], {
        Outer: {
          anyOf: [{ type: 'string' }, { type: 'number' }, { nullable: true }],
        },
      });
    });

    it('keeps the discriminator on the referenced union', () => {
      const pet = z
        .discriminatedUnion('type', [
          z.object({ type: z.literal('dog') }).openapi('Dog'),
          z.object({ type: z.literal('cat') }).openapi('Cat'),
        ])
        .openapi('Pet');
      const outer = z.union([pet, z.string()]).openapi('Outer');

      expect(createSchemas([outer])?.schemas).toMatchObject({
        Pet: { discriminator: { propertyName: 'type' } },
        Outer: {
          anyOf: [{ $ref: '#/components/schemas/Pet' }, { type: 'string' }],
        },
      });
    });
  });
});
