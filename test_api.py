import requests

codes = [
    """
    void add_vectors(int n, const float* A, const float* B, float* C) {
        for (int i = 0; i < n; i++) C[i] = A[i] + B[i];
    }
    """,
    """
    void compute_polynomials(int n, const float* x, float* y) {
        for (int i = 0; i < n; i++) {
            float val = x[i];
            y[i] = 1.0f + 2.5f * val + 3.1f * (val * val);
        }
    }
    """
]

for i, code in enumerate(codes):
    res = requests.post("http://localhost:8000/optimize", json={"code": code}).json()
    best = res["best"]
    print(f"Code {i+1} Best: T1={best['tile_l1']}, T2={best['tile_l2']}, Unroll={best['unroll']}, Predicted={best['predicted_time_ms']:.2f}ms")
