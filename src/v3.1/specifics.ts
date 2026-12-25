import type {
  ReferenceObject,
  SchemaObject,
  SchemaObjectType,
} from 'openapi3-ts/oas31';
import { OpenApiVersionSpecifics } from '../openapi-generator';
import { ZodNumericCheck, TupleItemSchemas } from '../types';
import { objectEquals, uniq } from '../lib/lodash';
import { numberBounds } from '../lib/number-bounds';

export class OpenApiGeneratorV31Specifics implements OpenApiVersionSpecifics {
  get nullType() {
    return { type: 'null' } as const;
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
  ): { type?: SchemaObject['type'] } {
    if (!type) {
      // 'null' is considered a type in Open API 3.1.0 => not providing a type includes null
      return {};
    }

    // Open API 3.1.0 made the `nullable` key invalid and instead you use type arrays
    if (isNullable) {
      const typeArray = Array.isArray(type) ? type : [type];

      // If the type already contained null we do not want to have it twice.
      // this is possible for example in z.null usages or z.lazy recursive usages
      const nullableType = uniq<SchemaObjectType>([...typeArray, 'null']);

      return { type: nullableType };
    }

    return { type };
  }

  mapNullableOfRef(
    ref: ReferenceObject,
    isNullable: boolean
  ): ReferenceObject | { oneOf: (ReferenceObject | { type: 'null' })[] } {
    if (isNullable) {
      return {
        oneOf: [ref, this.nullType],
      };
    }
    return ref;
  }

  mapTupleItems({ prefix, rest }: TupleItemSchemas) {
    return {
      ...(prefix.length > 0 && { prefixItems: prefix }),
      ...(rest && { items: rest }),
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
        [lower.inclusive ? 'minimum' : 'exclusiveMinimum']: lower.value,
      }),
      ...(upper && {
        [upper.inclusive ? 'maximum' : 'exclusiveMaximum']: upper.value,
      }),
    };
  }
}
