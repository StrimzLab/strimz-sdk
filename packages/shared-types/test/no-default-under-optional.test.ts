import { describe, expect, it } from 'vitest'
import { z } from 'zod'
import * as exported from '../src/index.js'

// zod 4 fills in a default even when it sits under .optional() or .partial(); zod 3
// left the field out. On an update that silently overwrites stored values, so an
// optional field must never wrap a default.
function defaultsUnderOptional(
  schema: z.ZodType,
  path: string,
  seen = new Set<z.ZodType>(),
): string[] {
  if (seen.has(schema)) return []
  seen.add(schema)
  const walk = (child: z.ZodType, at: string) => defaultsUnderOptional(child, at, seen)

  if (schema instanceof z.ZodOptional) {
    let inner = schema.unwrap() as z.ZodType
    while (inner instanceof z.ZodNullable || inner instanceof z.ZodOptional) {
      inner = inner.unwrap() as z.ZodType
    }
    if (inner instanceof z.ZodDefault || inner instanceof z.ZodPrefault) return [path]
    return walk(inner, path)
  }
  if (schema instanceof z.ZodObject) {
    return Object.entries(schema.shape as Record<string, z.ZodType>).flatMap(([k, v]) =>
      walk(v, `${path}.${k}`),
    )
  }
  if (schema instanceof z.ZodNullable || schema instanceof z.ZodDefault) {
    return walk(schema.unwrap() as z.ZodType, path)
  }
  if (schema instanceof z.ZodArray) return walk(schema.element as z.ZodType, `${path}[]`)
  if (schema instanceof z.ZodRecord) return walk(schema.valueType as z.ZodType, `${path}{}`)
  if (schema instanceof z.ZodUnion) {
    return (schema.options as z.ZodType[]).flatMap((o, i) => walk(o, `${path}|${i}`))
  }
  if (schema instanceof z.ZodPipe) {
    return [...walk(schema.in as z.ZodType, path), ...walk(schema.out as z.ZodType, path)]
  }
  if (schema instanceof z.ZodIntersection) {
    return [
      ...walk(schema._zod.def.left as z.ZodType, path),
      ...walk(schema._zod.def.right as z.ZodType, path),
    ]
  }
  return []
}

describe('exported schemas', () => {
  it('never put a default under an optional field', () => {
    const found = Object.entries(exported)
      .filter((entry): entry is [string, z.ZodType] => entry[1] instanceof z.ZodType)
      .flatMap(([name, schema]) => defaultsUnderOptional(schema, name))
    expect(found).toEqual([])
  })
})
