"""Cross-reference CIPO queue entries with EPO OPS family publication dates.

Keep only the earliest dated document in each reporting authority and its
distance in days from the Canadian publication. Never persist an OPS response.
"""
import base64
from datetime import date, datetime, timezone
from itertools import zip_longest
import json
import os
from pathlib import Path
import re
import time
from urllib.error import HTTPError
from urllib.request import HTTPRedirectHandler, Request, build_opener
from xml.etree import ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
BASE = "https://ops.epo.org/3.2/"
LIMIT = 48


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None


def request(path, auth, body=None):
    req = Request(BASE + path, data=body, headers={
        "User-Agent": "CoolCode Patent Attic (https://coolcode.ca/patentattic/)",
        "Authorization": auth, "Accept": "application/json" if body else "application/ops+xml"})
    with build_opener(NoRedirect).open(req, timeout=20) as response:
        data = response.read(4_000_001)
        if len(data) > 4_000_000:
            raise ValueError("oversized response")
        return data, response.headers.get("X-Throttling-Control", "")


def token(key, secret):
    credentials = base64.b64encode((key + ":" + secret).encode()).decode()
    data, _ = request("auth/accesstoken", "Basic " + credentials, b"grant_type=client_credentials")
    bearer = json.loads(data)["access_token"]
    if not bearer or not isinstance(bearer, str):
        raise ValueError("invalid token")
    return "Bearer " + bearer


def compare(xml, number):
    if b"<!DOCTYPE" in xml.upper():
        raise ValueError("unexpected DTD")
    root = ET.fromstring(xml)
    earliest, reference = {}, None
    for member in root.iterfind(".//{*}family-member"):
        for doc in member.findall("{*}publication-reference/{*}document-id"):
            if doc.get("document-id-type") != "docdb":
                continue
            cc, num, kind, stamp = [(doc.findtext("{*}" + k) or "").strip()
                                    for k in ("country", "doc-number", "kind", "date")]
            if not (re.fullmatch("[A-Z]{2}", cc) and re.fullmatch("[A-Z0-9]{1,20}", num)
                    and re.fullmatch("[A-Z0-9]{1,3}", kind) and re.fullmatch("[0-9]{8}", stamp)):
                continue
            try:
                when = datetime.strptime(stamp, "%Y%m%d").date()
            except ValueError:
                continue
            if (cc, num, kind) == ("CA", number, "A1"):
                reference = when
            if cc != "CA":
                pair = (when, cc + num + kind)
                earliest[cc] = min(pair, earliest.get(cc, pair))
    if reference is None:
        raise ValueError("Canadian publication not matched")
    rows = sorted(((when - reference).days, identifier) for when, identifier in earliest.values())
    return reference.isoformat(), rows


def candidates(rows, prior):
    groups = {}
    for row in sorted(rows, key=lambda r: r[5]):
        number, title, _, ipc = row[:4]
        if number not in prior and title and re.fullmatch("[0-9]{7}", number):
            groups.setdefault(ipc[:1] or "?", []).append(row)
    return [r for group in zip_longest(*groups.values()) for r in group if r][:LIMIT]


def capture(edition, path):
    key = os.environ.get("EPO_OPS_CONSUMER_KEY", "").strip()
    secret = os.environ.get("EPO_OPS_CONSUMER_SECRET", "").strip()
    if not key or not secret:
        print("::warning::EPO OPS integration requires both GitHub secrets.")
        return
    data = json.loads(path.read_text()) if path.exists() else {"comparisons": {}}
    if data.get("edition") == edition["updated"]:
        print("This CIPO edition has already been checked against EPO OPS.")
        return
    auth = token(key, secret)
    print("EPO OPS authorization succeeded.")
    records = data["comparisons"]
    last_request = 0
    failures = added = 0
    start = time.monotonic()
    today = datetime.now(timezone.utc).date().isoformat()
    for row in candidates(edition["rows"], records):
        if failures >= 4 or time.monotonic() - start > 310:
            break
        number, title, applicant, ipc = row[:4]
        # Family inquiries are limited to one per second. Leave headroom.
        time.sleep(max(0, 2.25 - (time.monotonic() - last_request)))
        last_request = time.monotonic()
        try:
            body, throttle = request("rest-services/family/publication/docdb/CA." + number + ".A1", auth)
            publication, others = compare(body, number)
        except HTTPError as exc:
            print(f"OPS family lookup returned HTTP {exc.code}.")
            if exc.code != 404:
                break
            failures += 1
            continue
        except (ET.ParseError, ValueError, OSError) as exc:
            print("No usable publication match", type(exc).__name__)
            failures += 1
            continue
        failures = 0
        records[number] = dict(title=title, applicant=applicant, ipc=ipc,
                               edition=edition["updated"], checked=today,
                               published=publication, others=others)
        added += 1
        if re.search(r"family\s*=\s*(?:red|black)", throttle, re.I):
            break
    if not added:
        print("::warning::No new EPO family matches. Keeping previous comparisons.")
        return
    data.update(edition=edition["updated"], checked=today)
    temp = path.with_suffix(".tmp")
    temp.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n")
    temp.replace(path)
    print(f"Verified {added} new Canadian publication matches. Total {len(records)}.")


if __name__ == "__main__":
    try:
        capture(json.loads((ROOT/"dist/pregrants.json").read_text()), ROOT/"dist/family-index.json")
    except HTTPError as error:
        print(f"::warning::OPS authorization returned HTTP {error.code}. Previous comparisons retained.")
    except Exception as error:
        print(f"::warning::OPS unavailable ({type(error).__name__}). Previous comparisons retained.")
