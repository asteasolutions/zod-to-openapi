import { ZodType, ZodUnion } from 'zod';
import { MapNullableOfArray, MapSubSchema } from '../types';
import { isAnyZodType, isNullableSchema, isZodType } from '../lib/zod-is-type';
import { Metadata } from '../metadata';
import { UnionPreferredType } from '../zod-extensions';

export class UnionTransformer {
  constructor(private options?: { unionPreferredType?: UnionPreferredType }) {}

  transform(
    zodSchema: ZodUnion,
    isNullable: boolean,
    mapNullableOfArray: MapNullableOfArray,
    mapItem: MapSubSchema
  ) {
    if (this.isXor(zodSchema)) {
      // Each option must count as a single match, even if it's a union.
      const oneOf = zodSchema.def.options.filter(isAnyZodType).map(mapItem);

      // An outer .nullable() accepts null even if several options match it.
      if (isNullable && !isNullableSchema(zodSchema)) {
        return { anyOf: mapNullableOfArray([{ oneOf }]) };
      }

      return { oneOf };
    }

    const internalMetadata = Metadata.getInternalMetadata(zodSchema);

    const preferredType =
      internalMetadata?.unionPreferredType ??
      this.options?.unionPreferredType ??
      'anyOf';

    const options = this.flattenUnionTypes(zodSchema);

    const schemas = options.map(schema => {
      // If any of the underlying schemas of a union is .nullable then the whole union
      // would be nullable. `mapNullableOfArray` would place it where it belongs.
      // Therefor we are stripping the additional nullables from the inner schemas
      // See https://github.com/asteasolutions/zod-to-openapi/issues/149
      const optionToGenerate = this.unwrapNullable(schema);

      return mapItem(optionToGenerate);
    });

    return {
      [preferredType]: mapNullableOfArray(schemas),
    };
  }

  private isXor(schema: ZodUnion) {
    return (
      'inclusive' in schema.def &&
      schema.def.inclusive === false &&
      !('discriminator' in schema.def)
    );
  }

  private flattenUnionTypes(schema: ZodType, isRoot = true): ZodType[] {
    if (
      !isZodType(schema, 'ZodUnion') ||
      this.isXor(schema) ||
      (!isRoot && Metadata.getRefId(schema))
    ) {
      return [schema];
    }

    const options = schema.def.options;

    return options.flatMap(option =>
      isAnyZodType(option) ? this.flattenUnionTypes(option, false) : []
    );
  }

  private unwrapNullable(schema: ZodType): ZodType {
    if (isZodType(schema, 'ZodNullable')) {
      const unwrapped = schema.unwrap();
      if (isAnyZodType(unwrapped)) {
        if (Metadata.getRefId(schema) !== Metadata.getRefId(unwrapped)) {
          return schema;
        }

        return this.unwrapNullable(unwrapped);
      }
    }
    return schema;
  }
}
