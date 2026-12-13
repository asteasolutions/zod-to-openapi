import { MapNullableType, MapSubSchema, SchemaObject } from '../types';
import { ZodTuple } from 'zod';
import { OpenApiVersionSpecifics } from '../openapi-generator';
import { isAnyZodType, isOptionalSchema } from '../lib/zod-is-type';

export class TupleTransformer {
  constructor(private versionSpecifics: OpenApiVersionSpecifics) {}

  transform(
    zodSchema: ZodTuple,
    mapNullableType: MapNullableType,
    mapItem: MapSubSchema
  ): SchemaObject {
    const { items, rest } = zodSchema._zod.def;

    const schemas = items.map(item =>
      isAnyZodType(item) ? mapItem(item) : {}
    );

    if (rest && isAnyZodType(rest)) {
      let minItems = items.length;
      while (minItems > 0) {
        const item = items[minItems - 1];
        if (!item || !isAnyZodType(item) || !isOptionalSchema(item)) {
          break;
        }
        minItems--;
      }

      return {
        ...mapNullableType('array'),
        ...this.versionSpecifics.mapTupleItems(schemas, mapItem(rest)),
        minItems,
      };
    }

    return {
      ...mapNullableType('array'),
      ...this.versionSpecifics.mapTupleItems(schemas),
    };
  }
}
