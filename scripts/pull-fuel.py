#!/usr/bin/env python3
"""Pull anonymized interaction replay bundles from howmuch-adapt.derekbreden.com.

Usage:
  lockbox run -e howmuch-adapt-admin -- python3 scripts/pull-fuel.py [--slug 3d-printing-cost-calculator] [--limit 50] [--out fuel.json]
"""

import argparse
import hashlib
import hmac
import json
import os
import sys
import urllib.parse
import urllib.request

DEFAULT_BASE = "https://howmuch-adapt.derekbreden.com"


def derive_admin_token():
    direct = os.environ.get("HOWMUCH_ADAPT_ADMIN") or os.environ.get("FUEL_ADMIN_TOKEN")
    if direct:
        return direct
    door_secret = os.environ.get("DOOR_SECRET")
    if door_secret:
        return hmac.new(door_secret.encode("utf-8"), b"howmuch-adapt-admin-v1", hashlib.sha256).hexdigest()
    return ""


def main():
    ap = argparse.ArgumentParser(description="Pull interaction replay fuel from howmuch-adapt.")
    ap.add_argument("--base", default=os.environ.get("HOWMUCH_ADAPT_URL", DEFAULT_BASE))
    ap.add_argument("--slug", default="")
    ap.add_argument("--limit", type=int, default=50)
    ap.add_argument("--out", default="", help="Optional path to save full JSON bundle")
    args = ap.parse_args()

    token = derive_admin_token()
    if not token:
        print("Missing DOOR_SECRET / HOWMUCH_ADAPT_ADMIN (run via lockbox run -e door-secret -- python3 scripts/pull-fuel.py)", file=sys.stderr)
        return 2

    q = urllib.parse.urlencode({k: v for k, v in [("slug", args.slug), ("limit", args.limit)] if v})
    url = f"{args.base.rstrip('/')}/v1/fuel?{q}"
    req = urllib.request.Request(
        url,
        headers={
            "Authorization": f"Bearer {token}",
            "User-Agent": "howmuch-pull-fuel/1.0",
            "Accept": "application/json",
        },
    )
    with urllib.request.urlopen(req, timeout=15) as r:
        data = json.load(r)

    if args.out:
        with open(args.out, "w") as f:
            json.dump(data, f, indent=2)
        print(f"Saved {data.get('count', 0)} turns to {args.out}")

    turns = data.get("turns", [])
    print(f"Total turns fetched: {len(turns)}")
    for day in data.get("spend_recent_days", [])[:5]:
        print(f"  Spend {day['day']}: ${day['usd']:.4f} ({day['calls']} calls)")
    print()
    for t in turns:
        post = [f"{e['action']}({e['val']})" for e in t.get("post_events", [])]
        print(
            f"[{t['created_at'][:19]}] /{t['page_slug']} ({t['viewport']['kind']}) "
            f"dwell={t['dwell_ms']}ms -> {t['tool_chosen']} ({t['latency_ms']}ms, ${t['est_cost_usd']:.4f})"
        )
        print(f"  State:  {t['state_summary']}")
        print(f"  Prompt: {t['user_prompt']!r}")
        if post:
            print(f"  After:  {', '.join(post[:8])}")
        print()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
