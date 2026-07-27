"""Postgres-backed tests for the M16 per-subscription/account analysis scope.

The cost, recommendation, governance-posture and AI-summary read paths all gain
an optional ``subscription_id`` filter. The contract is *additive*: omitting it
must reproduce today's aggregate response byte-for-byte (no breaking change),
while passing one re-scopes the figures to that single account.

Uses the `db` fixture (real Postgres via testcontainers). Rows sit well clear of
the day-window boundary so a ±1 day clock skew can't reclassify them.
"""

from __future__ import annotations

import datetime as dt

from cloudwarden import models as m

# Two accounts of the SAME provider plus a cross-provider row, so a
# subscription filter is provably distinct from the existing provider filter.
SUBS = {"sub-a": "azure", "sub-b": "azure"}


def _seed_subs() -> None:
    from cloudwarden.storage import schema
    from cloudwarden.storage.db import session_scope

    with session_scope() as s:
        s.add(schema.Subscription(subscription_id="sub-a", display_name="Prod", provider="azure"))
        s.add(
            schema.Subscription(subscription_id="sub-b", display_name="Sandbox", provider="azure")
        )


def _seed_costs(rows: list[tuple[int, float, str, str, str, str]]) -> None:
    """Each row is ``(day_offset, cost, subscription_id, provider, resource_type, location)``."""
    from cloudwarden.storage import schema
    from cloudwarden.storage.db import session_scope

    today = dt.date.today()
    with session_scope() as s:
        for i, (offset, cost, sub, prov, rtype, loc) in enumerate(rows):
            s.add(
                schema.CostSnapshot(
                    usage_date=today - dt.timedelta(days=offset),
                    resource_id=f"/{sub}/r-{i}",
                    meter_category="Compute",
                    cost_type="Amortized",
                    subscription_id=sub,
                    provider=prov,
                    resource_type=rtype,
                    location=loc,
                    cost=cost,
                    currency="USD",
                )
            )


def _seed_run_with_recs(
    run_id: str, subscription_id: str, started: dt.datetime, recs: list[m.Recommendation]
) -> None:
    """Create a succeeded run for a subscription (explicit ``started_at`` for a
    deterministic 'latest') and attach recommendations to it."""
    from cloudwarden.storage import repository as repo
    from cloudwarden.storage import schema
    from cloudwarden.storage.db import session_scope

    with session_scope() as s:
        s.add(
            schema.Run(
                run_id=run_id,
                subscription_id=subscription_id,
                started_at=started,
                status="succeeded",
                metric_lookback_days=14,
                cost_lookback_days=30,
                mock=True,
            )
        )
        s.flush()
        repo.replace_recommendations(s, run_id, recs)


def _total(
    days: int = 30, provider: str | None = None, subscription_id: str | None = None
) -> float:
    from cloudwarden.storage import repository as repo
    from cloudwarden.storage.db import session_scope

    with session_scope() as s:
        return repo.total_cost(s, days=days, provider=provider, subscription_id=subscription_id)


# --------------------------------------------------------------------------- #
# Cost scoping
# --------------------------------------------------------------------------- #
def test_cost_summary_scoped_to_single_subscription_excludes_others(db) -> None:
    _seed_subs()
    _seed_costs(
        [
            (1, 10.0, "sub-a", "azure", "vm", "eastus"),
            (1, 4.0, "sub-b", "azure", "vm", "eastus"),
        ]
    )
    assert _total(30, subscription_id="sub-a") == 10.0
    assert _total(30, subscription_id="sub-b") == 4.0


def test_cost_summary_without_subscription_id_matches_aggregate(db) -> None:
    _seed_subs()
    _seed_costs(
        [
            (1, 10.0, "sub-a", "azure", "vm", "eastus"),
            (1, 4.0, "sub-b", "azure", "vm", "eastus"),
        ]
    )
    # No subscription_id → the pooled, all-account total (unchanged behaviour).
    assert _total(30) == 14.0
    assert _total(30, subscription_id=None) == 14.0


def test_cost_scope_combines_subscription_and_provider_filters(db) -> None:
    _seed_subs()
    _seed_costs(
        [
            (1, 10.0, "sub-a", "azure", "vm", "eastus"),
            (1, 5.0, "sub-a", "aws", "ec2", "us-east-1"),  # same account, other cloud
            (1, 3.0, "sub-b", "azure", "vm", "eastus"),
        ]
    )
    assert _total(30, subscription_id="sub-a") == 15.0  # both clouds of sub-a
    assert _total(30, provider="azure") == 13.0  # azure across accounts
    assert _total(30, provider="azure", subscription_id="sub-a") == 10.0  # the intersection


def test_cost_by_type_region_resource_scope_to_subscription(db) -> None:
    from cloudwarden.storage import repository as repo
    from cloudwarden.storage.db import session_scope

    _seed_subs()
    _seed_costs(
        [
            (1, 10.0, "sub-a", "azure", "vm", "eastus"),
            (1, 6.0, "sub-b", "azure", "disk", "westus"),
        ]
    )
    with session_scope() as s:
        by_type = repo.cost_by_type(s, days=30, subscription_id="sub-a")
        by_region = repo.cost_by_region(s, days=30, subscription_id="sub-a")
        by_resource = repo.cost_by_resource(s, subscription_id="sub-a")

    assert by_type == [{"resource_type": "vm", "cost": 10.0, "currency": "USD"}]
    assert by_region == [{"location": "eastus", "cost": 10.0, "currency": "USD"}]
    assert [r["resource_id"] for r in by_resource] == ["/sub-a/r-0"]


def test_cost_by_resource_without_subscription_matches_aggregate(db) -> None:
    from cloudwarden.storage import repository as repo
    from cloudwarden.storage.db import session_scope

    _seed_subs()
    _seed_costs(
        [
            (1, 10.0, "sub-a", "azure", "vm", "eastus"),
            (1, 6.0, "sub-b", "azure", "disk", "westus"),
        ]
    )
    with session_scope() as s:
        rows = repo.cost_by_resource(s)
    assert {r["resource_id"] for r in rows} == {"/sub-a/r-0", "/sub-b/r-1"}


def test_cost_trend_scopes_to_subscription(db) -> None:
    from cloudwarden.storage import repository as repo
    from cloudwarden.storage.db import session_scope

    _seed_subs()
    _seed_costs(
        [
            (1, 10.0, "sub-a", "azure", "vm", "eastus"),
            (1, 4.0, "sub-b", "azure", "vm", "eastus"),
        ]
    )
    with session_scope() as s:
        scoped = repo.cost_trend(s, days=30, subscription_id="sub-a")
        pooled = repo.cost_trend(s, days=30)
    assert scoped["total"] == 10.0
    assert pooled["total"] == 14.0  # unchanged aggregate


def test_cost_monthly_scopes_to_subscription(db) -> None:
    from cloudwarden.storage import repository as repo
    from cloudwarden.storage.db import session_scope

    _seed_subs()
    _seed_costs(
        [
            (1, 10.0, "sub-a", "azure", "vm", "eastus"),
            (1, 4.0, "sub-b", "azure", "vm", "eastus"),
        ]
    )
    with session_scope() as s:
        scoped = repo.cost_monthly(s, months=1, subscription_id="sub-a")
        pooled = repo.cost_monthly(s, months=1)
    assert scoped["series"][-1]["cost"] == 10.0
    assert pooled["series"][-1]["cost"] == 14.0


# --------------------------------------------------------------------------- #
# Recommendation scoping (via the runs join — recommendations has no sub id)
# --------------------------------------------------------------------------- #
def test_recommendations_scoped_by_subscription_via_run_join(db) -> None:
    from cloudwarden.storage import repository as repo
    from cloudwarden.storage.db import session_scope

    _seed_subs()
    base = dt.datetime(2026, 1, 1, tzinfo=dt.UTC)
    _seed_run_with_recs(
        "run-a",
        "sub-a",
        base,
        [m.Recommendation(resource_id="/sub-a/vm-1", category="shutdown", action="deallocate")],
    )
    _seed_run_with_recs(
        "run-b",
        "sub-b",
        base + dt.timedelta(hours=1),  # the globally-latest succeeded run
        [m.Recommendation(resource_id="/sub-b/vm-2", category="downsize", action="resize")],
    )

    with session_scope() as s:
        a = repo.latest_recommendations(s, subscription_id="sub-a")
        b = repo.latest_recommendations(s, subscription_id="sub-b")
        pooled = repo.latest_recommendations(s)  # v_latest_recommendations = latest run (run-b)

    assert [r["resource_id"] for r in a] == ["/sub-a/vm-1"]
    assert [r["resource_id"] for r in b] == ["/sub-b/vm-2"]
    assert [r["resource_id"] for r in pooled] == ["/sub-b/vm-2"]  # unchanged behaviour


# --------------------------------------------------------------------------- #
# Governance posture scoping
# --------------------------------------------------------------------------- #
def test_governance_posture_filters_by_subscription(db) -> None:
    from cloudwarden.storage import repository as repo
    from cloudwarden.storage.db import session_scope

    def seed_exec(s, *, eid, pid, sub, matched):
        repo.create_policy_execution(s, execution_id=eid, policy_id=pid, subscription_id=sub)
        repo.finish_policy_execution(s, eid, status="succeeded", resources_matched=matched)

    with session_scope() as s:
        pid = repo.create_policy(
            s,
            name="scope-p",
            resource_type="azure.vm",
            spec={"policies": [{"name": "scope-p", "resource": "azure.vm"}]},
        )["id"]
        seed_exec(s, eid="scope-a", pid=pid, sub="sub-a", matched=3)
        seed_exec(s, eid="scope-b", pid=pid, sub="sub-b", matched=1)

    with session_scope() as s:
        scoped = repo.governance_posture(s, subscription_id="sub-a")
        pooled = repo.governance_posture(s)

    assert scoped["totals"]["violations"] == 3
    assert {r["subscription_id"] for r in scoped["by_subscription"]} == {"sub-a"}
    assert pooled["totals"]["violations"] == 4  # unchanged aggregate across accounts


# --------------------------------------------------------------------------- #
# AI summary scoping
# --------------------------------------------------------------------------- #
def test_ai_summary_scopes_to_subscription_latest_run(db) -> None:
    from cloudwarden.storage import repository as repo
    from cloudwarden.storage import schema
    from cloudwarden.storage.db import session_scope

    base = dt.datetime(2026, 1, 1, tzinfo=dt.UTC)
    with session_scope() as s:
        for rid, sub, off in (("sum-a", "sub-a", 0), ("sum-b", "sub-b", 1)):
            s.add(
                schema.Run(
                    run_id=rid,
                    subscription_id=sub,
                    started_at=base + dt.timedelta(hours=off),
                    status="succeeded",
                    mock=True,
                )
            )
            s.flush()
            repo.upsert_ai_summary(
                s,
                rid,
                m.AISummary(provider="stub", model="m", executive_summary=f"summary for {sub}"),
            )

    with session_scope() as s:
        a = repo.latest_ai_summary(s, subscription_id="sub-a")
        pooled = repo.latest_ai_summary(s)  # latest run overall = sum-b

    assert a is not None and a["executive_summary"] == "summary for sub-a"
    assert pooled is not None and pooled["executive_summary"] == "summary for sub-b"


# --------------------------------------------------------------------------- #
# API surface — the query param threads through and stays backwards-compatible
# --------------------------------------------------------------------------- #
def test_api_cost_endpoints_accept_subscription_id(db) -> None:
    from fastapi.testclient import TestClient

    from cloudwarden.api.main import app

    _seed_subs()
    _seed_costs(
        [
            (1, 10.0, "sub-a", "azure", "vm", "eastus"),
            (1, 4.0, "sub-b", "azure", "vm", "eastus"),
        ]
    )
    c = TestClient(app)
    assert c.get("/api/costs/summary?subscription_id=sub-a").json()["total"] == 10.0
    # "all" is the aggregate sentinel — same as omitting the param entirely.
    assert c.get("/api/costs/summary?subscription_id=all").json()["total"] == 14.0
    assert c.get("/api/costs/summary").json()["total"] == 14.0


def test_api_posture_accepts_subscription_id(db) -> None:
    from fastapi.testclient import TestClient

    from cloudwarden.api.main import app
    from cloudwarden.storage import repository as repo
    from cloudwarden.storage.db import session_scope

    with session_scope() as s:
        pid = repo.create_policy(
            s,
            name="api-scope-p",
            resource_type="azure.vm",
            spec={"policies": [{"name": "api-scope-p", "resource": "azure.vm"}]},
        )["id"]
        repo.create_policy_execution(
            s, execution_id="api-a", policy_id=pid, subscription_id="sub-a"
        )
        repo.finish_policy_execution(s, "api-a", status="succeeded", resources_matched=2)
        repo.create_policy_execution(
            s, execution_id="api-b", policy_id=pid, subscription_id="sub-b"
        )
        repo.finish_policy_execution(s, "api-b", status="succeeded", resources_matched=5)

    c = TestClient(app)
    scoped = c.get("/api/governance/posture?subscription_id=sub-a").json()
    assert scoped["totals"]["violations"] == 2
    assert c.get("/api/governance/posture").json()["totals"]["violations"] == 7
