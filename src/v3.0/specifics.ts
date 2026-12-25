import type { ReferenceObject, SchemaObject } from 'openapi3-ts/oas30';
import { OpenApiVersionSpecifics } from '../openapi-generator';
import { ZodNumericCheck, TupleItemSchemas } from '../types';
import { objectEquals, uniq } from '../lib/lodash';
import { numberBounds } from '../lib/number-bounds';

export class OpenApiGeneratorV30Specifics implements OpenApiVersionSpecifics {
  get nullType() {
    return { nullable: true };
  }

  mapNullableOfArray(
    objects: (SchemaObject | ReferenceObject)[],
    isNullable: boolean
  ): (SchemaObject | ReferenceObject)[] {
    if (
      isNullable &&
      !objects.some(object => objectEquals(object, this.nullType))
    ) {
      return [...objects, this.nullType];
    }
    return objects;
  }

  mapNullableType(
    type: NonNullable<SchemaObject['type']> | undefined,
    isNullable: boolean
  ): Pick<SchemaObject, 'type' | 'nullable'> {
    return {
      ...(type ? { type } : undefined),
      ...(isNullable ? this.nullType : undefined),
    };
  }

  mapNullableOfRef(
    ref: ReferenceObject,
    isNullable: boolean
  ): ReferenceObject | { allOf: (ReferenceObject | { nullable: boolean })[] } {
    if (isNullable) {
      return {
        allOf: [ref, this.nullType],
      };
    }
    return ref;
  }

  mapTupleItems({ prefix, rest }: TupleItemSchemas) {
    const uniqueSchemas = uniq(rest ? [...prefix, rest] : prefix);

    return {
      items:
        uniqueSchemas.length === 1
          ? uniqueSchemas[0]
          : { anyOf: uniqueSchemas },
    };
  }

  getNumberChecks(
    checks: ZodNumericCheck[]
  ): Pick<
    SchemaObject,
    'minimum' | 'exclusiveMinimum' | 'maximum' | 'exclusiveMaximum'
  > {
    const { lower, upper } = numberBounds(checks);

    return {
      ...(lower && {
        minimum: lower.value,
        ...(!lower.inclusive && { exclusiveMinimum: true }),
      }),
      ...(upper && {
        maximum: upper.value,
        ...(!upper.inclusive && { exclusiveMaximum: true }),
      }),
    };
  }
}
