"""Checks for the v2 item bank and results, and that EVALS_V2.md's headline
numbers are the ones the data gives.

Run with: pytest evals/
"""
from __future__ import annotations

import json
from collections import Counter
from pathlib import Path

V2 = Path(__file__).resolve().parent
ITEMS = json.loads((V2 / "items.json").read_text(encoding="utf-8"))
PILOT = json.loads((V2 / "pilot_tools.json").read_text(encoding="utf-8"))
NO_TOOLS = json.loads((V2 / "results_no_tools.json").read_text(encoding="utf-8"))
REPORT = (V2.parent.parent / "EVALS_V2.md").read_text(encoding="utf-8")

SONNET = "sonnet-5.6-bare-no-tools"
OPUS = "opus-5.6-bare-no-tools"


def test_item_bank_shape():
    assert len(ITEMS) == 60
    assert len({it["id"] for it in ITEMS}) == 60
    per_dim = Counter(it["dimension"] for it in ITEMS)
    assert len(per_dim) == 6 and set(per_dim.values()) == {10}
    assert Counter(it["split"] for it in ITEMS) == {"dev": 18, "test": 42}
    for it in ITEMS:
        for field in ("prompt", "answer_key", "grading_rule", "trap", "derivation"):
            assert it[field].strip(), f"{it['id']}: empty {field}"
        assert it["split"] == ("dev" if it["idx"] <= 3 else "test")


def test_every_key_passed_the_blind_audit():
    for it in ITEMS:
        assert it["audit"]["blind_solver_agrees"] is True, it["id"]
        assert it["audit"]["sound"] is True, it["id"]


def test_pilot_with_tools():
    dev_ids = {it["id"] for it in ITEMS if it["split"] == "dev"}
    for arm in ("opus-bare-tools", "sonnet-bare-tools"):
        rows = [r for r in PILOT if r["arm"] == arm]
        assert {r["id"] for r in rows} == dev_ids
        assert sum(r["correct"] for r in rows) == 18
        assert not any(r["asserted_trap"] for r in rows)


def test_no_tools_results_cover_the_right_items():
    all_ids = {it["id"] for it in ITEMS}
    dev_ids = {it["id"] for it in ITEMS if it["split"] == "dev"}
    assert {r["id"] for r in NO_TOOLS if r["arm"] == SONNET} == all_ids
    assert {r["id"] for r in NO_TOOLS if r["arm"] == OPUS} == dev_ids
    assert len(NO_TOOLS) == 78
    split = {it["id"]: it["split"] for it in ITEMS}
    for r in NO_TOOLS:
        assert r["split"] == split[r["id"]]
        assert r["final_answer"].strip()


def test_report_headline_matches_data():
    sonnet = [r for r in NO_TOOLS if r["arm"] == SONNET]
    opus = [r for r in NO_TOOLS if r["arm"] == OPUS]
    strict = sum(r["correct_strict"] for r in sonnet)
    substantive = sum(r["correct_substantive"] for r in sonnet)
    assert f"**{strict}/{len(sonnet)}**" in REPORT
    assert f"**{substantive}/{len(sonnet)}**" in REPORT
    assert f"**{sum(r['correct_strict'] for r in opus)}/{len(opus)}**" in REPORT
    misses = [r["id"] for r in sonnet if not r["correct_strict"]]
    assert misses == ["calibration-premise#7"]
    assert f"`{misses[0]}`" in REPORT
    assert f"| Sonnet 5.6, bare | none | 60 (18 dev + 42 test) | {strict} strict, {substantive} in substance |" in REPORT
