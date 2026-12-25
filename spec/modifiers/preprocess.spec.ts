import { z } from 'zod';
import { expectSchema } from '../lib/helpers';

describe('preprocess', () => {
  it('supports preprocessed string -> boolean schema', () => {
    expectSchema(
      [
        z
          .preprocess(arg => {
            if (typeof arg === 'boolean') {
              return arg;
            }

            if (typeof arg === 'string') {
              if (arg === 'true') return true;
              if (arg === 'false') return false;
            }

            return undefined;
          }, z.boolean())
          .openapi('PreprocessedBoolean'),
      ],
      {
        PreprocessedBoolean: {
          type: 'boolean',
        },
      }
    );
  });

  it('supports preprocessed string -> number schema', () => {
    expectSchema(
      [
        z
          .preprocess(arg => {
            if (typeof arg === 'number') {
              return arg;
            }

            if (typeof arg === 'string') {
              return parseInt(arg, 10);
            }

            return undefined;
          }, z.number())
          .openapi('PreprocessedNumber'),
      ],
      {
        PreprocessedNumber: {
          type: 'number',
        },
      }
    );
  });

  // TODO: This test should probably be made to work.
  it.skip('can automatically register schemas in preprocess', () => {
    const schema = z
      .preprocess(arg => {
        if (typeof arg === 'boolean') {
          return arg;
        }

        if (typeof arg === 'string') {
          if (arg === 'true') return true;
          if (arg === 'false') return false;
        }

        return undefined;
      }, z.boolean().openapi('PlainBoolean'))
      .openapi('PreprocessedBoolean');

    expectSchema([schema], {
      PlainBoolean: {
        type: 'boolean',
      },
      PreprocessedBoolean: {
        type: 'boolean',
      },
    });
  });

  it('supports functions that throw for missing and null values', () => {
    const split = z.preprocess(
      value => (value as string).split(','),
      z.array(z.string())
    );
    const trim = z
      .string()
      .nullable()
      .transform(value => value!.trim());

    expectSchema([z.object({ split, trim }).openapi('Test')], {
      Test: {
        type: 'object',
        properties: {
          split: { type: 'array', items: { type: 'string' } },
          trim: { type: 'string' },
        },
        required: ['split', 'trim'],
      },
    });
  });

  it('does not hide that async schemas are not supported', () => {
    const schema = z
      .string()
      .nullable()
      .refine(async () => true)
      .openapi('Test');

    expect(() => expectSchema([schema], {})).toThrow(z.core.$ZodAsyncError);
  });
});
