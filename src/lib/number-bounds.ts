import type { $ZodCheckGreaterThan, $ZodCheckLessThan } from 'zod/core';
import { ZodNumericCheck } from '../types';

interface Bound {
  value: number;
  inclusive: boolean;
}

/**
 * The strictest lower and upper bound. A schema can have several, as in
 * `z.number().positive().min(10)`, but OpenAPI only has room for one of each.
 */
export function numberBounds(checks: ZodNumericCheck[]): {
  lower: Bound | undefined;
  upper: Bound | undefined;
} {
  let lower: Bound | undefined;
  let upper: Bound | undefined;

  for (const check of checks) {
    if (check._zod.def.check === 'greater_than') {
      const { value, inclusive } = (check as $ZodCheckGreaterThan)._zod.def;
      const bound = { value: Number(value), inclusive };

      if (!lower || isStricter(bound, bound.value - lower.value)) {
        lower = bound;
      }
    }

    if (check._zod.def.check === 'less_than') {
      const { value, inclusive } = (check as $ZodCheckLessThan)._zod.def;
      const bound = { value: Number(value), inclusive };

      if (!upper || isStricter(bound, upper.value - bound.value)) {
        upper = bound;
      }
    }
  }

  return { lower, upper };
}

function isStricter(bound: Bound, difference: number) {
  return difference > 0 || (difference === 0 && !bound.inclusive);
}
