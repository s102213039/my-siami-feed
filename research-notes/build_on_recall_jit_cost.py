#!/usr/bin/env python3
"""Minimal check of Build on Recall's cost identities and add-only JIT.

The paper's construction accounting (Section 3.3) compares three ways to pay
for a raw region of N tokens that becomes N1 memory tokens:

    serial     about N + 2 N1
    decoupled  about 2 N + N1
    aligned    about N + N1 + epsilon

Add-only JIT materializes each region once, on first query access.
This file does not call an LLM and does not reproduce LoCoMo or LifeBench.
Full system: https://github.com/N-E-E/Build-On-Recall
Ceiling: token formulas ignore scheduler contention and KV-cache fragmentation.
"""

from __future__ import annotations


def costs(n: int, n1: int, epsilon: int) -> dict[str, int]:
    if n <= 0 or n1 < 0 or epsilon < 0:
        raise ValueError("token lengths must be non-negative, N positive")
    return {
        "serial": n + 2 * n1,
        "decoupled": 2 * n + n1,
        "aligned": n + n1 + epsilon,
    }


def jit_build(accesses: list[list[str]]) -> tuple[list[str], int]:
    """accesses: per query, the region ids retrieved. Returns build order and build count."""
    built: list[str] = []
    seen: set[str] = set()
    for query in accesses:
        for region in query:
            if region not in seen:
                seen.add(region)
                built.append(region)
    return built, len(built)


def main() -> None:
    bill = costs(n=768, n1=64, epsilon=8)
    assert bill["aligned"] < bill["decoupled"]
    assert bill["aligned"] < bill["serial"]
    # N much larger than N1 is the regime where duplicated raw prefill hurts.
    assert bill["decoupled"] > bill["serial"]

    order, builds = jit_build(
        [
            ["a", "b"],
            ["b", "c"],
            ["a"],
            [],
        ]
    )
    assert order == ["a", "b", "c"]
    assert builds == 3
    eager = 4  # one build per region even if never read; toy has no unread region
    assert builds <= eager
    print("aligned", bill["aligned"], "decoupled", bill["decoupled"], "builds", builds)


if __name__ == "__main__":
    main()
