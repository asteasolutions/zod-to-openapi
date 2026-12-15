import { MapNullableType, MapSubSchema, SchemaObject } from '../types';
import { ZodTuple } from 'zod';
import { OpenApiVersionSpecifics } from '../openapi-generator';
import { isAnyZodType, isOptionalSchema } from '../lib/zod-is-type';
import { findLastIndex } from '../lib/lodash';

export class TupleTransformer {
  constructor(private versionSpecifics: OpenApiVersionSpecifics) {}

  transform(
    zodSchema: ZodTuple,
    mapNullableType: MapNullableType,
    mapItem: MapSubSchema
  ): SchemaObject {
    const { items, rest } = zodSchema._zod.def;

    const prefix = items.map(item => (isAnyZodType(item) ? mapItem(item) : {}));
    const restSchema = rest && isAnyZodType(rest) ? mapItem(rest) : undefined;
    const minItems = this.countRequiredItems(items);

    return {
      ...mapNullableType('array'),
      ...this.versionSpecifics.mapTupleItems({ prefix, rest: restSchema }),
      ...(minItems > 0 && { minItems }),
      ...(!restSchema && { maxItems: items.length }),
    };
  }

  /**
   * Zod lets a tuple omit only its trailing optional items, so an optional
   * item followed by a required one still counts as required.
   */
  private countRequiredItems(items: ZodTuple['_zod']['def']['items']) {
    const lastRequiredIndex = findLastIndex(
      items,
      item => !isAnyZodType(item) || !isOptionalSchema(item)
    );

    return lastRequiredIndex + 1;
  }
}
