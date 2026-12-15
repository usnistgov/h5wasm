#!/usr/bin/env node

import { strict as assert } from 'assert';
import { existsSync, mkdirSync, unlinkSync } from 'fs';
import { join } from 'path';
import h5wasm from "h5wasm/node";

// An array member's column holds one value per row, given nested as it is read
// back or as a flat run of rows x product(dimensions) values.
const compound_dtype = [
  ["id", "<i"],
  ["pos", "<d", [3]],
  ["m", "<f", [2, 2]],
  ["pts", [["x", "<d"], ["y", "<h"]], [2]],
];

function compound_data() {
  return new Map([
    ['id', new Int32Array([1, 2])],
    ['pos', [[1, 2, 3], [4, 5, 6]]],
    ['m', new Float32Array([0, 1, 2, 3, 4, 5, 6, 7])],
    ['pts', new Map([
      ['x', [1.5, 2.5, 3.5, 4.5]],
      ['y', [1, 2, 3, 4]],
    ])],
  ]);
}

const compound_value = [
  [1, [1, 2, 3], [[0, 1], [2, 3]], [[1.5, 1], [2.5, 2]]],
  [2, [4, 5, 6], [[4, 5], [6, 7]], [[3.5, 3], [4.5, 4]]],
];

function tmpfile(name) {
  const PATH = join(".", "test", "tmp");
  if (!(existsSync(PATH))) {
    mkdirSync(PATH);
  }
  return join(PATH, name);
}

async function create_array_datasets() {
  await h5wasm.ready;
  const FILEPATH = tmpfile("create_array_datasets.h5");

  const write_file = new h5wasm.File(FILEPATH, "w");
  write_file.create_dataset({name: "compound", data: compound_data(), dtype: compound_dtype});
  write_file.create_dataset({name: "vectors", data: [[1, 2, 3], [4, 5, 6]], dtype: ["<d", [3]]});
  write_file.close();

  const read_file = new h5wasm.File(FILEPATH, "r");
  const compound = read_file.get("compound");
  assert.deepEqual(compound.shape, [2]);
  assert.deepEqual(compound.dtype, compound_dtype);
  assert.deepEqual(compound.value, compound_value);

  const vectors = read_file.get("vectors");
  assert.deepEqual(vectors.shape, [2]);
  assert.deepEqual(vectors.value, [[1, 2, 3], [4, 5, 6]]);
  assert.deepEqual(vectors.value, [[1, 2, 3], [4, 5, 6]]);
  assert.deepEqual(vectors.dtype, ["<d", [3]]);

  read_file.close();
  unlinkSync(FILEPATH);
}

async function write_slice_array_member() {
  await h5wasm.ready;
  const FILEPATH = tmpfile("write_slice_array_member.h5");

  const write_file = new h5wasm.File(FILEPATH, "w");
  const dset = write_file.create_dataset({
    name: "particles",
    data: new Map([
      ['id', new Int32Array([1, 2, 3, 4, 5])],
      ['pos', [[1, 1, 1], [2, 2, 2], [3, 3, 3], [4, 4, 4], [5, 5, 5]]],
    ]),
    dtype: [["id", "<i"], ["pos", "<d", [3]]],
  });

  // Overwrite rows 2 and 3 (the range [2, 4) ), giving pos flat this time
  dset.write_slice([[2, 4]], new Map([
    ['id', new Int32Array([99, 100])],
    ['pos', new Float64Array([9, 9.5, 9.75, 10, 10.5, 10.75])],
  ]));
  write_file.close();

  const read_file = new h5wasm.File(FILEPATH, "r");
  assert.deepEqual(read_file.get("particles").value, [
    [1, [1, 1, 1]],
    [2, [2, 2, 2]],
    [99, [9, 9.5, 9.75]],
    [100, [10, 10.5, 10.75]],
    [5, [5, 5, 5]],
  ]);

  read_file.close();
  unlinkSync(FILEPATH);
}

async function create_array_attributes() {
  await h5wasm.ready;
  const FILEPATH = tmpfile("create_array_attributes.h5");

  const write_file = new h5wasm.File(FILEPATH, "w");
  write_file.create_attribute("compound", compound_data(), null, compound_dtype);
  write_file.create_attribute("pairs", [[1, 2], [3, 4], [5, 6]], null, ["<i", [2]]);
  write_file.close();

  const read_file = new h5wasm.File(FILEPATH, "r");
  const compound = read_file.attrs["compound"];
  assert.deepEqual(compound.shape, [2]);
  assert.deepEqual(compound.dtype, compound_dtype);
  assert.deepEqual(compound.value, compound_value);

  const pairs = read_file.attrs["pairs"];
  assert.deepEqual(pairs.shape, [3]);
  assert.deepEqual(pairs.dtype, ["<i", [2]]);
  assert.deepEqual(pairs.value, [[1, 2], [3, 4], [5, 6]]);

  read_file.close();
  unlinkSync(FILEPATH);
}

export const tests = [
  {
    description: "Create datasets with ARRAY datatypes, as compound members and top-level",
    test: create_array_datasets
  },
  {
    description: "Write slice to COMPOUND dataset with an ARRAY member",
    test: write_slice_array_member
  },
  {
    description: "Create attributes with ARRAY datatypes, as compound members and top-level",
    test: create_array_attributes
  },
];

export default tests;
