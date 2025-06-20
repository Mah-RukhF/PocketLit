// HnswSearch.h
#ifndef HnswSearch_h
#define HnswSearch_h

#include <stdint.h>

#ifdef __cplusplus
extern "C" {
#endif

int hnsw_search(
    const float* query_ptr,
    size_t dim,
    size_t k,
    int* out_ptr,
    const char* dir_ptr,
    const char* base_ptr
);

#ifdef __cplusplus
}
#endif

#endif /* HnswSearch_h */