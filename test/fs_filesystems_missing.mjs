#!/usr/bin/env node

import { test } from 'node:test';
import { strict as assert } from 'assert';
import { Module, ready } from 'h5wasm';

async function fs_filesystems_workerfs_present() {
  await ready;
  // In Emscripten builds with WORKERFS/IDBFS included, the filesystems are exposed
  // directly on the Module object as Module.WORKERFS, Module.IDBFS, Module.MEMFS.
  // This is the older, direct access route that should work once the linker keeps
  // the filesystems in the bundle. The test will fail before a fix that includes
  // WORKERFS in the build and pass after the fix.
  assert.ok(Module.WORKERFS, 'Module.WORKERFS should be present for lazy local-file loading');
  // The README example: FS.mount(FS.filesystems.WORKERFS, ...) is deprecated.
  // The direct route is FS.mount(Module.WORKERFS, ...), which should be usable.
  // Verify the mount function accepts the Module reference without throwing.
  assert.doesNotThrow(() => {
    // We don't actually mount to avoid side effects; we just verify the reference is usable.
    const fsType = Module.WORKERFS;
    // Basic sanity: the object should have the expected shape for a filesystem
    assert.ok(fsType && typeof fsType === 'object', 'Module.WORKERFS should be an object');
  });
}

async function fs_filesystems_idbfs_present() {
  await ready;
  assert.ok(Module.IDBFS, 'Module.IDBFS should be present for persistent file store');
  assert.doesNotThrow(() => {
    const fsType = Module.IDBFS;
    assert.ok(fsType && typeof fsType === 'object', 'Module.IDBFS should be an object');
    // The README persistent store example should be possible via the direct route:
    // FS.mount(Module.IDBFS, {}, '/home/web_user')
    // We verify the reference exists; actual mounting is left to user code.
  });
}

export const tests = [
  {
    description: 'Module.WORKERFS is present for lazy local-file loading',
    test: fs_filesystems_workerfs_present,
  },
  {
    description: 'Module.IDBFS is present for persistent file store',
    test: fs_filesystems_idbfs_present,
  },
];

for (const t of tests) test(t.description, t.test);

export default tests;
