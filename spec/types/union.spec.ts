import { z } from 'zod';
import { OpenApiGeneratorV3, OpenAPIRegistry } from '../../src';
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
    it('preserves references to registered nested unions', () => {
      const textModification = z
        .union([z.object({ x: z.number() }), z.object({ y: z.number() })])
        .openapi('RequestedTextModification');
      const chairModification = z
        .union([z.object({ z: z.number() }), z.object({ a: z.number() })])
        .openapi('RequestedChairModification');
      const subcategoryModification = z
        .union([textModification, chairModification])
        .openapi('RequestedSubcategoryModification');

      const expected: Parameters<typeof expectSchema<'3.0.0'>>[1] = {
        RequestedTextModification: {
          anyOf: [
            {
              type: 'object',
              properties: { x: { type: 'number' } },
              required: ['x'],
            },
            {
              type: 'object',
              properties: { y: { type: 'number' } },
              required: ['y'],
            },
          ],
        },
        RequestedChairModification: {
          anyOf: [
            {
              type: 'object',
              properties: { z: { type: 'number' } },
              required: ['z'],
            },
            {
              type: 'object',
              properties: { a: { type: 'number' } },
              required: ['a'],
            },
          ],
        },
        RequestedSubcategoryModification: {
          anyOf: [
            { $ref: '#/components/schemas/RequestedTextModification' },
            { $ref: '#/components/schemas/RequestedChairModification' },
          ],
        },
      };

      expectSchema(
        [textModification, chairModification, subcategoryModification],
        expected
      );
      expectSchema([subcategoryModification], expected);
    });

    it('preserves references to registered nested unions in 3.1.0', () => {
      const textModification = z
        .union([z.object({ x: z.number() }), z.object({ y: z.number() })])
        .openapi('RequestedTextModification');
      const chairModification = z
        .union([z.object({ z: z.number() }), z.object({ a: z.number() })])
        .openapi('RequestedChairModification');
      const subcategoryModification = z
        .union([textModification, chairModification])
        .openapi('RequestedSubcategoryModification');

      expectSchema(
        [textModification, chairModification, subcategoryModification],
        {
          RequestedTextModification: {
            anyOf: [
              {
                type: 'object',
                properties: { x: { type: 'number' } },
                required: ['x'],
              },
              {
                type: 'object',
                properties: { y: { type: 'number' } },
                required: ['y'],
              },
            ],
          },
          RequestedChairModification: {
            anyOf: [
              {
                type: 'object',
                properties: { z: { type: 'number' } },
                required: ['z'],
              },
              {
                type: 'object',
                properties: { a: { type: 'number' } },
                required: ['a'],
              },
            ],
          },
          RequestedSubcategoryModification: {
            anyOf: [
              { $ref: '#/components/schemas/RequestedTextModification' },
              { $ref: '#/components/schemas/RequestedChairModification' },
            ],
          },
        },
        { version: '3.1.0' }
      );
    });

    it('preserves references to registered nested unions via OpenAPIRegistry', () => {
      const registry = new OpenAPIRegistry();

      const textModification = registry.register(
        'RequestedTextModification',
        z.union([z.object({ x: z.number() }), z.object({ y: z.number() })])
      );
      const chairModification = registry.register(
        'RequestedChairModification',
        z.union([z.object({ z: z.number() }), z.object({ a: z.number() })])
      );
      registry.register(
        'RequestedSubcategoryModification',
        z.union([textModification, chairModification])
      );

      const { components } = new OpenApiGeneratorV3(
        registry.definitions
      ).generateComponents();

      expect(components?.schemas?.['RequestedSubcategoryModification']).toEqual(
        {
          anyOf: [
            { $ref: '#/components/schemas/RequestedTextModification' },
            { $ref: '#/components/schemas/RequestedChairModification' },
          ],
        }
      );
    });

    it('flattens unregistered nested unions', () => {
      const inner = z.union([z.string(), z.number()]);
      const outer = z.union([inner, z.boolean()]).openapi('Outer');

      expectSchema([outer], {
        Outer: {
          anyOf: [{ type: 'string' }, { type: 'number' }, { type: 'boolean' }],
        },
      });
    });

    it('flattens unregistered nested unions while preserving registered nested unions', () => {
      const registeredLeaf = z
        .string()
        .or(z.number())
        .or(z.boolean())
        .openapi('RegisteredLeaf');
      const registeredSibling = z
        .union([z.object({ id: z.string() }), z.object({ code: z.number() })])
        .openapi('RegisteredSibling');
      const unregisteredMiddle = z.union([
        registeredLeaf,
        z.object({ flag: z.boolean() }),
      ]);
      const outer = z
        .union([unregisteredMiddle, registeredSibling])
        .openapi('Outer');

      expectSchema([outer], {
        RegisteredLeaf: {
          anyOf: [{ type: 'string' }, { type: 'number' }, { type: 'boolean' }],
        },
        RegisteredSibling: {
          anyOf: [
            {
              type: 'object',
              properties: { id: { type: 'string' } },
              required: ['id'],
            },
            {
              type: 'object',
              properties: { code: { type: 'number' } },
              required: ['code'],
            },
          ],
        },
        Outer: {
          anyOf: [
            { $ref: '#/components/schemas/RegisteredLeaf' },
            {
              type: 'object',
              properties: { flag: { type: 'boolean' } },
              required: ['flag'],
            },
            { $ref: '#/components/schemas/RegisteredSibling' },
          ],
        },
      });
    });

    it('preserves references to nested unions registered with .meta({ id })', () => {
      const innerA = z.union([z.string(), z.number()]).meta({ id: 'InnerA' });
      const innerB = z.union([z.boolean(), z.date()]).meta({ id: 'InnerB' });
      const outer = z.union([innerA, innerB]).meta({ id: 'Outer' });

      expectSchema([innerA, innerB, outer], {
        InnerA: {
          anyOf: [{ type: 'string' }, { type: 'number' }],
        },
        InnerB: {
          anyOf: [{ type: 'boolean' }, { type: 'string', format: 'date-time' }],
        },
        Outer: {
          anyOf: [
            { $ref: '#/components/schemas/InnerA' },
            { $ref: '#/components/schemas/InnerB' },
          ],
        },
      });
    });

    it('preserves references to registered nested unions with unionPreferredType', () => {
      const inner = z
        .union([z.string(), z.number()])
        .openapi('Inner', {}, { unionPreferredType: 'anyOf' });
      const outer = z.union([inner, z.boolean()]).openapi('Outer');

      expectSchema(
        [inner, outer],
        {
          Inner: {
            anyOf: [{ type: 'string' }, { type: 'number' }],
          },
          Outer: {
            oneOf: [
              { $ref: '#/components/schemas/Inner' },
              { type: 'boolean' },
            ],
          },
        },
        { unionPreferredType: 'oneOf' }
      );
    });

    it('preserves references to registered nullable nested unions', () => {
      const registeredNullable = z
        .union([z.string(), z.number()])
        .nullable()
        .openapi('NullableUnion');
      const outerWithRegisteredNullable = z
        .union([registeredNullable, z.boolean()])
        .openapi('OuterWithRegisteredNullable');

      expectSchema([registeredNullable, outerWithRegisteredNullable], {
        NullableUnion: {
          anyOf: [{ type: 'string' }, { type: 'number' }, { nullable: true }],
        },
        OuterWithRegisteredNullable: {
          anyOf: [
            { $ref: '#/components/schemas/NullableUnion' },
            { type: 'boolean' },
            { nullable: true },
          ],
        },
      });

      const nonNullable = z.union([z.string(), z.number()]).openapi('Inner');
      const outerWithNullableUsage = z
        .union([nonNullable.nullable(), z.boolean()])
        .openapi('OuterWithNullableUsage');

      expectSchema([outerWithNullableUsage], {
        Inner: {
          anyOf: [{ type: 'string' }, { type: 'number' }],
        },
        OuterWithNullableUsage: {
          anyOf: [
            { $ref: '#/components/schemas/Inner' },
            { type: 'boolean' },
            { nullable: true },
          ],
        },
      });
    });

    it('preserves references to registered discriminated unions inside unions', () => {
      const dog = z
        .object({ type: z.literal('dog'), bark: z.boolean() })
        .openapi('Dog');
      const cat = z
        .object({ type: z.literal('cat'), meow: z.boolean() })
        .openapi('Cat');
      const pet = z.discriminatedUnion('type', [dog, cat]).openapi('Pet');
      const outer = z.union([pet, z.string()]).openapi('Outer');

      expectSchema([dog, cat, pet, outer], {
        Dog: {
          type: 'object',
          properties: {
            type: { type: 'string', enum: ['dog'] },
            bark: { type: 'boolean' },
          },
          required: ['type', 'bark'],
        },
        Cat: {
          type: 'object',
          properties: {
            type: { type: 'string', enum: ['cat'] },
            meow: { type: 'boolean' },
          },
          required: ['type', 'meow'],
        },
        Pet: {
          oneOf: [
            { $ref: '#/components/schemas/Dog' },
            { $ref: '#/components/schemas/Cat' },
          ],
          discriminator: {
            propertyName: 'type',
            mapping: {
              dog: '#/components/schemas/Dog',
              cat: '#/components/schemas/Cat',
            },
          },
        },
        Outer: {
          anyOf: [{ $ref: '#/components/schemas/Pet' }, { type: 'string' }],
        },
      });
    });
  });
});
