import { test } from "node:test";
import assert from "node:assert/strict";
import { categorySegments } from "@/components/dashboard/category-segments";

test("o gráfico posiciona fatias proporcionais e limita o comprimento mínimo a zero", () => {
  const items = [{ percentage: 75 }, { percentage: 24 }, { percentage: 1 }];
  const expected = [
    { length: 73, offset: 0 },
    { length: 22, offset: -75 },
    { length: 0, offset: -99 },
  ];
  assert.deepEqual(categorySegments(items, 100, 2), expected);
  assert.deepEqual(categorySegments(items, 100, 2), expected);
  assert.deepEqual(categorySegments([], 100, 2), []);
});
