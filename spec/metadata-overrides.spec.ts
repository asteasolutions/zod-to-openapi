import { z } from 'zod';
import { expectSchema } from './lib/helpers';

describe('metadata overrides', () => {
  it.todo(
    'throws error for openapi data to be provided for unrecognized literal types'
  );

  it.todo(
    'throws error for openapi data to be provided for unrecognized enum types'
  );

  it('does not infer the type if one is provided using .openapi', () => {
    const schema = z.string().openapi('StringAsNumber', { type: 'number' });
    expectSchema([schema], {
      StringAsNumber: { type: 'number' },
    });
  });

  it('can remove .openapi properties', () => {
    const schema = z
      .string()
      .openapi('Test', { description: 'test', deprecated: true })
      .openapi({ description: undefined, deprecated: undefined });

    expectSchema([schema], {
      Test: { type: 'string' },
    });
  });

  it('generates schemas with metadata', () => {
    expectSchema(
      [z.string().openapi('SimpleString', { description: 'test' })],
      { SimpleString: { type: 'string', description: 'test' } }
    );
  });

  it('supports .openapi for registered schemas', () => {
    const StringSchema = z.string().openapi('String');

    const TestSchema = z
      .object({
        key: StringSchema.openapi({ example: 'test', deprecated: true }),
      })
      .openapi('Test');

    expectSchema([StringSchema, TestSchema], {
      String: {
        type: 'string',
      },
      Test: {
        type: 'object',
        properties: {
          key: {
            allOf: [
              { $ref: '#/components/schemas/String' },
              { example: 'test', deprecated: true },
            ],
          },
        },
        required: ['key'],
      },
    });
  });

  it('only adds overrides for new metadata properties', () => {
    const StringSchema = z.string().openapi('String', {
      description: 'old field',
      title: 'same title',
      examples: ['same array'],
      discriminator: { propertyName: 'sameProperty' },
    });

    const TestSchema = z
      .object({
        key: StringSchema.openapi({
          title: 'same title',
          examples: ['same array'],
          example: 'new field',
          discriminator: { propertyName: 'sameProperty' },
        }),
      })
      .openapi('Test');

    expectSchema([StringSchema, TestSchema], {
      String: {
        description: 'old field',
        title: 'same title',
        examples: ['same array'],
        discriminator: { propertyName: 'sameProperty' },
        type: 'string',
      },
      Test: {
        type: 'object',
        properties: {
          key: {
            allOf: [
              { $ref: '#/components/schemas/String' },
              { example: 'new field' },
            ],
          },
        },
        required: ['key'],
      },
    });
  });

  it('does not add schema calculated overrides if type is provided in .openapi', () => {
    const StringSchema = z.string().openapi('String', {
      example: 'existing field',
    });

    const TestSchema = z
      .object({
        key: StringSchema.nullable().openapi({ type: 'boolean' }),
      })
      .openapi('Test');

    expectSchema([StringSchema, TestSchema], {
      String: {
        example: 'existing field',
        type: 'string',
      },
      Test: {
        type: 'object',
        properties: {
          key: {
            allOf: [
              { $ref: '#/components/schemas/String' },
              { type: 'boolean' },
            ],
          },
        },
        required: ['key'],
      },
    });
  });

  // This was broken with the metadata overrides code so this feels like
  // the best support for it
  it('supports referencing zod effects', () => {
    const EmptySchema = z
      .object({})
      .transform(obj => obj as { [key: string]: never })
      .openapi('Empty', {
        type: 'object',
      });

    const TestSchema = z.object({ key: EmptySchema }).openapi('Test');

    expectSchema([EmptySchema, TestSchema], {
      Empty: {
        type: 'object',
      },
      Test: {
        type: 'object',
        required: ['key'],
        properties: {
          key: {
            $ref: '#/components/schemas/Empty',
          },
        },
      },
    });
  });

  it('supports referencing zod effects in unions', () => {
    const EmptySchema = z
      .object({})
      .transform(obj => obj as { [key: string]: never })
      .openapi('Empty', {
        type: 'object',
      });

    const UnionTestSchema = z
      .union([z.string(), EmptySchema])
      .openapi('UnionTest', {
        description: 'Union with empty object',
      });

    expectSchema([EmptySchema, UnionTestSchema], {
      Empty: {
        type: 'object',
      },
      UnionTest: {
        anyOf: [{ type: 'string' }, { $ref: '#/components/schemas/Empty' }],
        description: 'Union with empty object',
      },
    });
  });

  it('does not leak overrides of the first usage into the referenced schema', () => {
    const StringSchema = z
      .string()
      .openapi('String', { description: 'original' });

    const TestSchema = z
      .object({
        first: StringSchema.openapi({ description: 'first' }),
        second: StringSchema.openapi({ description: 'second' })
          .openapi({ deprecated: true })
          .optional(),
      })
      .openapi('Test');

    expectSchema([TestSchema], {
      String: { type: 'string', description: 'original' },
      Test: {
        type: 'object',
        properties: {
          first: {
            allOf: [
              { $ref: '#/components/schemas/String' },
              { description: 'first' },
            ],
          },
          second: {
            allOf: [
              { $ref: '#/components/schemas/String' },
              { description: 'second', deprecated: true },
            ],
          },
        },
        required: ['first'],
      },
    });
  });

  it('uses a new ref id given to an overridden schema', () => {
    const StringSchema = z.string().openapi('String');
    const RenamedSchema = StringSchema.openapi({
      description: 'renamed',
    }).openapi('Renamed');

    const TestSchema = z.object({ key: RenamedSchema }).openapi('Test');

    expectSchema([TestSchema], {
      Renamed: { type: 'string', description: 'renamed' },
      Test: {
        type: 'object',
        properties: { key: { $ref: '#/components/schemas/Renamed' } },
        required: ['key'],
      },
    });
  });

  it('keeps the referenced schema original for overridden recursive schemas', () => {
    const NodeSchema: z.ZodType<any> = z
      .object({
        get child() {
          return NodeSchema.openapi({ description: 'child' }).optional();
        },
      })
      .openapi('Node', { description: 'a node' });

    const TestSchema = z
      .object({ root: NodeSchema.openapi({ description: 'root' }) })
      .openapi('Test');

    expectSchema([TestSchema], {
      Node: {
        type: 'object',
        description: 'a node',
        properties: {
          // overrides on a self reference are not emitted (unchanged)
          child: { $ref: '#/components/schemas/Node' },
        },
      },
      Test: {
        type: 'object',
        properties: {
          root: {
            allOf: [
              { $ref: '#/components/schemas/Node' },
              { description: 'root' },
            ],
          },
        },
        required: ['root'],
      },
    });
  });
});
