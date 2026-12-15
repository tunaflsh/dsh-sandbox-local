import ctypes as C
import sys

PTX = b"""
.version 8.0
.target sm_75
.address_size 64

.visible .entry addone(
    .param .u64 src,
    .param .u64 dst,
    .param .u32 n
)
{
    .reg .pred %p<2>;
    .reg .b32 %r<8>;
    .reg .b64 %rd<8>;
    .reg .f32 %f<4>;

    mov.u32 %r1, %tid.x;
    mov.u32 %r2, %ctaid.x;
    mov.u32 %r3, %ntid.x;
    mad.lo.u32 %r4, %r2, %r3, %r1;
    ld.param.u32 %r5, [n];
    setp.ge.u32 %p1, %r4, %r5;
    @%p1 bra.uni DONE;
    ld.param.u64 %rd1, [src];
    ld.param.u64 %rd2, [dst];
    mul.wide.u32 %rd3, %r4, 4;
    add.u64 %rd4, %rd1, %rd3;
    add.u64 %rd5, %rd2, %rd3;
    ld.global.f32 %f1, [%rd4];
    add.f32 %f2, %f1, 0f3F800000;
    st.global.f32 [%rd5], %f2;
DONE:
    ret;
}
"""

cuda = C.CDLL("libcuda.so.1")
cuda.cuGetErrorString.argtypes = [C.c_int, C.POINTER(C.c_char_p)]
cuda.cuDeviceGetName.argtypes = [C.c_char_p, C.c_int, C.c_int]
cuda.cuCtxCreate_v2.argtypes = [C.POINTER(C.c_void_p), C.c_uint, C.c_int]
cuda.cuMemAlloc_v2.argtypes = [C.POINTER(C.c_uint64), C.c_size_t]
cuda.cuMemcpyHtoD_v2.argtypes = [C.c_uint64, C.c_void_p, C.c_size_t]
cuda.cuMemcpyDtoH_v2.argtypes = [C.c_void_p, C.c_uint64, C.c_size_t]
cuda.cuModuleLoadData.argtypes = [C.POINTER(C.c_void_p), C.c_char_p]
cuda.cuModuleGetFunction.argtypes = [C.POINTER(C.c_void_p), C.c_void_p, C.c_char_p]
cuda.cuLaunchKernel.argtypes = [
    C.c_void_p, C.c_uint, C.c_uint, C.c_uint,
    C.c_uint, C.c_uint, C.c_uint,
    C.c_uint, C.c_void_p, C.POINTER(C.c_void_p), C.POINTER(C.c_void_p),
]
cuda.cuMemAllocManaged.argtypes = [C.POINTER(C.c_uint64), C.c_size_t, C.c_uint]


def check(rc, what):
    if rc != 0:
        text = C.c_char_p()
        cuda.cuGetErrorString(rc, C.byref(text))
        print("FAIL", what, "rc=", rc, text.value)
        sys.exit(1)


dev = C.c_int()
check(cuda.cuInit(0), "cuInit")
check(cuda.cuDeviceGet(C.byref(dev), 0), "cuDeviceGet")
name = C.create_string_buffer(128)
check(cuda.cuDeviceGetName(name, 128, dev), "cuDeviceGetName")
ctx = C.c_void_p()
check(cuda.cuCtxCreate_v2(C.byref(ctx), 0, dev), "cuCtxCreate")

n = 1024
src = C.c_uint64()
dst = C.c_uint64()
check(cuda.cuMemAlloc_v2(C.byref(src), n * 4), "cuMemAlloc(src)")
check(cuda.cuMemAlloc_v2(C.byref(dst), n * 4), "cuMemAlloc(dst)")
host_in = (C.c_float * n)(*[float(i) for i in range(n)])
check(cuda.cuMemcpyHtoD_v2(src, host_in, n * 4), "memcpy H2D")

mod = C.c_void_p()
check(cuda.cuModuleLoadData(C.byref(mod), PTX), "cuModuleLoadData")
fn = C.c_void_p()
check(cuda.cuModuleGetFunction(C.byref(fn), mod, b"addone"), "cuModuleGetFunction")

p_src = C.c_uint64(src.value)
p_dst = C.c_uint64(dst.value)
p_n = C.c_uint32(n)
params = (C.c_void_p * 3)(
    C.cast(C.byref(p_src), C.c_void_p),
    C.cast(C.byref(p_dst), C.c_void_p),
    C.cast(C.byref(p_n), C.c_void_p),
)
check(cuda.cuLaunchKernel(fn, 4, 1, 1, 256, 1, 1, 0, None, params, None), "cuLaunchKernel")
check(cuda.cuCtxSynchronize(), "cuCtxSynchronize")

host_out = (C.c_float * n)()
check(cuda.cuMemcpyDtoH_v2(host_out, dst, n * 4), "memcpy D2H")
ok = all(abs(host_out[i] - (i + 1.0)) < 1e-6 for i in range(n))
print("device", name.value.decode(), "kernel_ok", ok, "sample", host_out[0], host_out[n - 1])
sys.exit(0 if ok else 1)
