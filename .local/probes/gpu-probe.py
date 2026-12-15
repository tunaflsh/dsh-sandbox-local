import sys

try:
    import torch
except Exception as error:  # noqa: BLE001 - probe only
    print("no torch:", error)
    sys.exit(0)

print("torch", torch.__version__, "cuda_available", torch.cuda.is_available())
if torch.cuda.is_available():
    print("device", torch.cuda.get_device_name(0))
    x = torch.randn(1024, 1024, device="cuda")
    y = x @ x
    torch.cuda.synchronize()
    print("matmul ok", float(y.sum()))
