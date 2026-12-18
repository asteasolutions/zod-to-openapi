import { ZodNumber } from 'zod';
import type { $ZodCheckMultipleOf } from 'zod/core';
import { MapNullableType, GetNumberChecks } from '../types';

export class NumberTransformer {
  transform(
    zodSchema: ZodNumber,
    mapNullableType: MapNullableType,
    getNumberChecks: GetNumberChecks
  ) {
    const checks = zodSchema.def.checks ?? [];
    const multiples = checks
      .filter(
        (check): check is $ZodCheckMultipleOf<number> =>
          check._zod.def.check === 'multiple_of'
      )
      .map(check => ({ multipleOf: Math.abs(check._zod.def.value) }))
      .filter(
        ({ multipleOf }) => multipleOf > 0 && Number.isFinite(multipleOf)
      );

    return {
      ...mapNullableType('number'),
      ...mapNullableType(zodSchema.format === 'safeint' ? 'integer' : 'number'),
      ...getNumberChecks(checks),
      ...(multiples.length > 1 ? { allOf: multiples } : multiples[0]),
    };
  }
}
