#!/usr/bin/env node

import bool_test from "./bool_test.mjs"
// tests for H5T_COMPOUND and H5T_ARRAY support
import compound_and_array_tests from "./compound_and_array_test.mjs";
import datatype_test from "./datatype_test.mjs";
import create_dataset from './create_group_dataset.mjs';
import read_to_array from './to_array_test.mjs';
import filters_test from './filters_test.mjs';
import test_links from './create_read_links.mjs';
import test_attributes from './create_delete_attributes.mjs';
import test_overwrite_dataset from './overwrite_dataset.mjs';
import create_chunked from './chunks_resize.mjs';
import bigendian_read from './bigendian_read.mjs';
import create_compressed from './create_read_compressed.mjs';
import dimension_labels from './dimension_labels.mjs';
import dimension_scales from './dimension_scales.mjs';
import references from './create_read_references.mjs';
import test_throwing_error_handler from './test_throwing_error_handler.mjs';
import test_empty from './empty_dataset_and_attrs.mjs';
import vlen_test from './vlen_test.mjs';
import track_order from './track_order.mjs';
import libver_test from './libver_test.mjs';
import swmr_test from './swmr_test.mjs';
import compound_write from './create_compound_dataset.mjs';
import array_write from './create_array_datatypes.mjs';
import subarray_write_test from './subarray_write_test.mjs';
import string_cset_test from './string_cset_test.mjs';
import float16_test from './float16_test.mjs';
import complex_test from './complex_test.mjs';
import electron_preload_test from './electron_preload_test.mjs';
import fs_filesystems_missing from './fs_filesystems_missing.mjs';

let tests = [];
const add_tests = (tests_in) => { /*global*/ tests = tests.concat(tests_in)}

add_tests(bool_test);
add_tests(compound_and_array_tests);
add_tests(create_dataset);
add_tests(read_to_array);
add_tests(datatype_test);
add_tests(filters_test);
add_tests(test_links);
add_tests(test_attributes);
add_tests(test_overwrite_dataset);
add_tests(create_chunked);
add_tests(bigendian_read);
add_tests(create_compressed);
add_tests(dimension_labels);
add_tests(dimension_scales);
add_tests(references);
add_tests(test_throwing_error_handler);
add_tests(test_empty);
add_tests(vlen_test);
add_tests(track_order);
add_tests(libver_test);
add_tests(swmr_test);
add_tests(compound_write);
add_tests(array_write);
add_tests(subarray_write_test);
add_tests(string_cset_test);
add_tests(float16_test);
add_tests(complex_test);
add_tests(electron_preload_test);
add_tests(fs_filesystems_missing);

let passed = true;
async function run_test(test) {
    try {
        await test.test();
        console.log('✓', test.description);
    }
    catch (error) {
        console.log('x', test.description);
        console.log(error.stack);
        passed = false;
    }
}

async function run_tests(tests) {
    for (let test of tests) {
        await run_test(test);
    }
}

await run_tests(tests);
if (!passed) {
    throw new Error("Tests did not complete successfuly");
}
