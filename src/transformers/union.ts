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

    // Move nullable wrappers on individual uses to the outer union (#149).
    const options = this.flattenUnionTypes(zodSchema).map(schema =>
      this.unwrapNullable(schema)
    );
    const schemas = options.map(mapItem);

    // A separate null branch would match twice if a union reference accepts null.
    if (
      preferredType === 'oneOf' &&
      isNullable &&
      options.some(
        option =>
          isZodType(option, ['ZodUnion', 'ZodNullable']) &&
          Metadata.getRefId(option) &&
          isNullableSchema(option)
      )
    ) {
      return { oneOf: schemas };
    }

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
        // Keep a nullable union's own registration, but unwrap Inner.nullable().
        if (
          Metadata.getRefId(schema) !== Metadata.getRefId(unwrapped) &&
          isZodType(Metadata.unwrapChained(unwrapped), 'ZodUnion')
        ) {
          return schema;
        }

        return this.unwrapNullable(unwrapped);
      }
    }
    return schema;
  }
}
