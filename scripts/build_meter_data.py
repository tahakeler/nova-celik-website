"""Turn the raw meter export into the small JSON file the website reads.

Usage: pip install -r requirements.txt && python scripts/build_meter_data.py

The meter was reconfigured during the recording: earlier rows report MW, MVA
and MWh, later rows kW, kVA and kWh. Rows are normalised to kW here by
comparing the reported power with voltage x current.
"""

import json
import math
from collections import defaultdict
from datetime import datetime, timedelta
from pathlib import Path
from statistics import mean

from openpyxl import load_workbook

ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / "data" / "meter-export.xlsx"
OUTPUT = ROOT / "src" / "data" / "meter.json"
BUCKET_MINUTES = 5


def read_rows():
    sheet = load_workbook(SOURCE, read_only=True, data_only=True).worksheets[0]
    rows = sheet.iter_rows(values_only=True)
    header = next(rows)
    for values in rows:
        # Some column names repeat; the first occurrence holds the reading.
        row = dict(reversed(list(zip(header, values))))
        if row.get("Create_Date") is None:
            continue
        stamp = row["Create_Date"]
        if not isinstance(stamp, datetime):
            stamp = datetime(1899, 12, 30) + timedelta(days=stamp)
        apparent = math.sqrt(3) * row["V_L_AVG"] * row["I_AVG"] / 1000
        scale = 1000 if row["kVA_Total"] < apparent / 100 else 1
        yield stamp, {
            "kw": row["kW_Total"] * scale,
            "kva": row["kVA_Total"] * scale,
            "i1": row["I_1"],
            "i2": row["I_2"],
            "i3": row["I_3"],
            "v": row["V_L_AVG"],
            "hz": row["Frequency"],
            "kwh": row["kWh_Summary"] * scale,
        }


def main():
    buckets = defaultdict(list)
    for stamp, row in read_rows():
        slot = stamp.replace(
            minute=stamp.minute - stamp.minute % BUCKET_MINUTES, second=0, microsecond=0
        )
        buckets[slot].append(row)

    days = defaultdict(list)
    for slot in sorted(buckets):
        rows = buckets[slot]
        digits = {"v": 1, "hz": 3}
        point = {"t": slot.hour * 60 + slot.minute}
        for key in ("kw", "kva", "i1", "i2", "i3", "v", "hz"):
            point[key] = round(mean(r[key] for r in rows), digits.get(key, 1))
        point["kwh"] = round(rows[-1]["kwh"], 1)
        days[slot.date().isoformat()].append(point)

    # Keep days with at least six hours of readings.
    kept = {d: p for d, p in days.items() if len(p) * BUCKET_MINUTES >= 360}
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT.write_text(json.dumps(kept, separators=(",", ":")) + "\n")
    for day, points in kept.items():
        print(day, len(points), "points")


if __name__ == "__main__":
    main()
