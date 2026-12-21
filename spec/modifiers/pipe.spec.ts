import { z } from 'zod';
import { expectSchema } from '../lib/helpers';

describe('pipe', () => {
  it.each(['3.0.0', '3.1.0', '3.2.0'] as const)(
    'keeps string formats after trimming in OpenAPI %s',
    version => {
      expectSchema(
        [
          z
            .string()
            .min(1)
            .trim()
            .pipe(z.email())
            .openapi('Email', { description: 'Contact email' }),
          z.string().trim().pipe(z.url()).optional().openapi('Website'),
          z.string().trim().pipe(z.iso.datetime()).openapi('Timestamp'),
        ],
        {
          Email: {
            type: 'string',
            minLength: 1,
            format: 'email',
            description: 'Contact email',
          },
          Website: { type: 'string', format: 'uri' },
          Timestamp: { type: 'string', format: 'date-time' },
        },
        { version }
      );
    }
  );

  it('respects explicit formats and does not infer a codec input from its output', () => {
    expectSchema(
      [
        z.string().pipe(z.email()).openapi('Contact', { format: 'custom' }),
        z
          .codec(z.string(), z.email(), {
            decode: name => name + '@example.org',
            encode: email => email.slice(0, email.indexOf('@')),
          })
          .openapi('Name'),
      ],
      {
        Contact: { type: 'string', format: 'custom' },
        Name: { type: 'string' },
      }
    );
  });

  it('can generate schema for pipes', () => {
    expectSchema(
      [
        z
          .date()
          .or(
            z
              .string()
              .min(1)
              .pipe(z.transform(val => z.coerce.date().parse(val)))
          )
          .openapi('PipedDate'),
      ],
      {
        PipedDate: {
          anyOf: [
            { type: 'string', format: 'date-time' },
            { type: 'string', minLength: 1 },
          ],
        },
      },
      { version: '3.1.0' }
    );
  });

  it('can generate schema for pipes with internal type transformation', () => {
    expectSchema(
      [
        z
          .number()
          .or(z.string())
          .pipe(z.transform(val => z.coerce.number().parse(val)))
          .openapi('PipedNumber'),
      ],
      {
        PipedNumber: { anyOf: [{ type: 'number' }, { type: 'string' }] },
      }
    );
  });
});
