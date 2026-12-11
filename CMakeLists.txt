cmake_minimum_required(VERSION 3.24)
include(FetchContent)

project(H5WASM
    DESCRIPTION "High level HDF5 read/write library"
    LANGUAGES CXX C
)

set (BASE_URL "https://github.com/usnistgov/libhdf5-wasm/releases/download/v0.7.0_7.0.1" CACHE STRING "")
# set (BASE_URL "$ENV{HOME}/dev/h5wasm-project/hdf5/dist" CACHE STRING "")

FetchContent_Declare(
  libhdf5-wasm
  URL ${BASE_URL}/HDF5-2.3.0-Emscripten.tar.gz
  URL_HASH SHA256=29e11a0eac648d0845d45f8f579ef1b3085c842b34aa215e403f6ce60658ae5b
)
if (NOT libhdf5-wasm_POPULATED)
  FetchContent_MakeAvailable(libhdf5-wasm)
endif()

set(HDF5_DIR ${libhdf5-wasm_SOURCE_DIR}/cmake)
find_package(HDF5 REQUIRED CONFIG)

# Whether to allow eval-based dynamic execution (DYNAMIC_EXECUTION=1).
# This is required for libhdf5's H5PL_load() to dlopen filter plugin .so
# files from the WASM filesystem. Without it, every external filter plugin
# (blosc2, zstd, bitshuffle, lz4, bz2, jpeg, zfp, bitround, bitgroom)
# silently fails to decode and returns garbage bytes — see
# the issue body for a minimal repro.
#
# Default OFF preserves the strict-CSP behavior introduced in PR #106
# (no 'unsafe-eval' needed). Builds for environments that need full
# h5wasm-plugins codec support should set this ON:
#     emcmake cmake .. -DH5WASM_ALLOW_DYNAMIC_EXECUTION=ON
option(H5WASM_ALLOW_DYNAMIC_EXECUTION
       "Allow eval-based dynamic execution (required for H5PL plugin dlopen)"
       OFF)
if (H5WASM_ALLOW_DYNAMIC_EXECUTION)
    set(DYNAMIC_EXECUTION_FLAG "-s DYNAMIC_EXECUTION=1")
else()
    set(DYNAMIC_EXECUTION_FLAG "-s DYNAMIC_EXECUTION=0")
endif()


add_executable(hdf5_util src/hdf5_util.cc)
target_link_libraries(hdf5_util PRIVATE hdf5::hdf5_hl)

set (EXPORTED_FUNCTIONS)
list (APPEND EXPORTED_FUNCTIONS
    H5Fopen H5Fclose H5Fcreate H5open
    malloc calloc free memset memcpy memmove realloc
    htonl htons ntohl ntohs
    H5allocate_memory H5free_memory
    pthread_mutex_init posix_memalign strcmp strcpy sscanf getenv
    stdin stdout stderr clock_gettime
    strlen strdup snprintf iprintf
    pthread_create pthread_mutex_lock pthread_mutex_unlock pthread_atfork pthread_once
    pthread_cond_init pthread_barrier_init pthread_attr_init pthread_attr_setdetachstate
    H5Pget_chunk H5Tget_class H5Sget_simple_extent_dims
    H5_libinit_g H5_libterm_g
    H5Pget_filter_by_id2 H5Pmodify_filter H5Pexist
    H5Tget_size H5Tget_native_type H5Tget_order
    H5Epush2 siprintf getTempRet0 __wasm_setjmp
    H5E_ERR_CLS_g H5E_PLINE_g H5E_CANTINIT_g H5E_CANTGET_g H5E_CANTFILTER_g
    H5E_BADTYPE_g H5E_BADVALUE_g H5E_ARGS_g H5E_CALLBACK_g H5E_CANTREGISTER_g
    H5E_RESOURCE_g H5E_NOSPACE_g H5E_OVERFLOW_g H5E_READERROR_g
    H5Sis_simple H5Pfill_value_defined
    H5T_NATIVE_UINT_g H5T_STD_U32BE_g H5T_STD_U32LE_g H5T_NATIVE_UINT32_g
    H5T_STD_U64BE_g H5T_NATIVE_UINT64_g H5T_STD_U64LE_g H5P_CLS_DATASET_CREATE_ID_g
    frexp frexpf log10 ldexpf __THREW__ __threwValue
)
list (TRANSFORM EXPORTED_FUNCTIONS PREPEND "'_")
list (TRANSFORM EXPORTED_FUNCTIONS APPEND "'")
list(JOIN EXPORTED_FUNCTIONS ", " EXPORTED_FUNCTIONS_STRING)


# Optional flags to set when building your project
set_target_properties(hdf5_util PROPERTIES
    LINK_FLAGS "-O2 --bind  \
    -lidbfs.js \
    -lworkerfs.js \
    -s MAIN_MODULE=2 \
    -s ALLOW_TABLE_GROWTH=1 \
    -s ALLOW_MEMORY_GROWTH=1 \
    ${DYNAMIC_EXECUTION_FLAG} \
    -s STACK_SIZE=2097152 \
    -s ENVIRONMENT=web,worker \
    -s SINGLE_FILE \
    -s EXPORT_ES6=1 \
    -s FORCE_FILESYSTEM=1 \
    -s EXPORTED_RUNTIME_METHODS=\"['ccall', 'cwrap', 'FS', 'AsciiToString', 'UTF8ToString', 'HEAPU8', 'MEMFS', 'IDBFS', 'WORKERFS']\" \
    -s EXPORTED_FUNCTIONS=\"${EXPORTED_FUNCTIONS_STRING}\""
    RUNTIME_OUTPUT_DIRECTORY ${CMAKE_CURRENT_SOURCE_DIR}/dist/esm
    RUNTIME_OUTPUT_NAME hdf5_util
    POSITION_INDEPENDENT_CODE ON
)

add_executable(hdf5_util_node src/hdf5_util.cc)
target_link_libraries(hdf5_util_node PRIVATE hdf5::hdf5_hl)
# No -s ASSERTIONS=1 here: it adds a startup check that throws if navigator.userAgent
# looks like a browser, which breaks loading in Electron preload scripts (#132).
set_target_properties(hdf5_util_node PROPERTIES
    LINK_FLAGS "-O2 --bind  \
    -s MAIN_MODULE=2 \
    -s NODEJS_CATCH_EXIT=0 \
    -s NODEJS_CATCH_REJECTION=0 \
    -s ALLOW_TABLE_GROWTH=1 \
    -s ALLOW_MEMORY_GROWTH=1 \
    ${DYNAMIC_EXECUTION_FLAG} \
    -s STACK_SIZE=2097152 \
    -s NODERAWFS=1 \
    -s FORCE_FILESYSTEM=1 \
    -s ENVIRONMENT=node \
    -s SINGLE_FILE \
    -s EXPORT_ES6=1 \
    -s EXPORTED_RUNTIME_METHODS=\"['ccall', 'cwrap', 'FS', 'AsciiToString', 'UTF8ToString', 'HEAPU8', 'MEMFS']\" \
    -s EXPORTED_FUNCTIONS=\"${EXPORTED_FUNCTIONS_STRING}\""
    RUNTIME_OUTPUT_DIRECTORY ${CMAKE_CURRENT_SOURCE_DIR}/dist/node
    RUNTIME_OUTPUT_NAME hdf5_util
    POSITION_INDEPENDENT_CODE ON
)
