#!/usr/bin/env python3
"""Check the ScaleShift identity: scale the partial dot, not each element.

NVFP4 stores a block scale per 16 elements. ScaleShift applies that scale to
the QK partial sum (and similarly to probabilities) instead of dequantizing
every K or V in registers first. For a positive block scale this is the same
dot product. This file does not run CUDA, vLLM, or a B200.
Upstream kernel: https://github.com/bosungan/ScaleShift
Ceiling: real E2M1 rounding and the two-block K=32 MMA split are not modeled.
"""

from __future__ import annotations


def dequant_dot(query: list[float], key: list[float], scale: float) -> float:
    return sum(q * (scale * k) for q, k in zip(query, key, strict=True))


def post_scale_dot(query: list[float], key: list[float], scale: float) -> float:
    return scale * sum(q * k for q, k in zip(query, key, strict=True))


def fixed_max_softmax(scores: list[float], maximum: float, power: int) -> list[float]:
    """Store exp(score - maximum) / 2^power, then the MMA scale would multiply it back.

    power >= 0. The restored values match ordinary exp(score - maximum).
    """
    if power < 0:
        raise ValueError("power-of-two scale must be non-negative")
    stored = [2.0 ** (score - maximum - power) for score in scores]
    restored = [value * (2.0 ** power) for value in stored]
    plain = [2.0 ** (score - maximum) for score in scores]
    return [a - b for a, b in zip(restored, plain, strict=True)]


def main() -> None:
    query = [0.5, -1.0, 0.25, 2.0]
    key = [1.0, 0.5, -0.5, 0.125]
    scale = 0.0625  # one E4M3-like positive block scale, not a real code point
    direct = dequant_dot(query, key, scale)
    shifted = post_scale_dot(query, key, scale)
    if abs(direct - shifted) > 1e-12:
        raise SystemExit(f"identity failed: {direct} vs {shifted}")
    gaps = fixed_max_softmax([1.0, 3.0, 2.5], maximum=3.0, power=3)
    if any(abs(gap) > 1e-12 for gap in gaps):
        raise SystemExit(f"softmax scale failed: {gaps}")
    print("identity_ok", f"{direct:.6f}")


if __name__ == "__main__":
    main()
