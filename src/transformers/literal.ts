import { ZodLiteral } from 'zod';
import { MapNullableType } from '../types';
import { BigIntTransformer } from './big-int';

export class LiteralTransformer {
  private bigIntTransformer = new BigIntTransformer();

  transform(
    zodSchema: ZodLiteral,
    isNullable: boolean,
    mapNullableType: MapNullableType
  ) {
    const value = zodSchema.def.values[0];
    const type = typeof value;

    if (
      type === 'boolean' ||
      type === 'number' ||
      type === 'string' ||
      type === 'object'
    ) {
      return {
        ...mapNullableType(type),
        enum: isNullable && value !== null ? [value, null] : [value],
      };
    }

    if (type === 'bigint') {
      return this.bigIntTransformer.transform(mapNullableType);
    }

    // Zod doesn't really support anything else anyways
    return mapNullableType('null');
  }
}
