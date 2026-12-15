import { z } from 'zod';
import { expectSchema } from '../lib/helpers';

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

  it('ignores a schema-level unionPreferredType override', () => {
    const xor = z
      .xor([z.string(), z.number()])
      .openapi('Test', {}, { unionPreferredType: 'anyOf' });

    expectSchema([xor], {
      Test: {
        oneOf: [{ type: 'string' }, { type: 'number' }],
      },
    });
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

  it('keeps an outer nullable wrapper separate from the xor options in 3.0.0', () => {
    const inner = z.xor([z.string().nullable(), z.number()]);
    const outer = z
      .xor([z.string().nullable(), z.number().nullable()])
      .nullable();

    expectSchema([inner.openapi('Inner'), outer.openapi('Outer')], {
      Inner: {
        oneOf: [{ type: 'string', nullable: true }, { type: 'number' }],
      },
      Outer: {
        anyOf: [
          {
            oneOf: [
              { type: 'string', nullable: true },
              { type: 'number', nullable: true },
            ],
          },
          { nullable: true },
        ],
      },
    });
  });

  it('keeps an outer nullable wrapper separate from the xor options in 3.1.0', () => {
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
