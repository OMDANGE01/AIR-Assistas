"""Deterministic AQI risk logic (CPCB India bands) and action rules."""
from impact import impact_for

BANDS = [
    (50, "Good", "#2e9e5b"), (100, "Satisfactory", "#8fbf3f"),
    (200, "Moderate", "#e0b000"), (300, "Poor", "#e07a1f"),
    (400, "Very Poor", "#d23b32"), (10**4, "Severe", "#d6336c"),
]

def risk_band(aqi: int) -> dict:
    for hi, name, color in BANDS:
        if aqi <= hi:
            return {"value": aqi, "level": name, "color": color}

def build_actions(aqi: int, p) -> list[dict]:
    vulnerable = p.kids or p.elderly or p.asthma
    bad, vbad = aqi > 200, aqi > 300
    a = []
    def add(id_, title, why, prio):
        a.append({"id": id_, "title": title, "why": why, "priority": prio,
                  "impact": impact_for(id_, p)})

    if vbad or (bad and vulnerable):
        who = "children, elderly family members or anyone with asthma" if vulnerable else "everyone"
        add("stay_in", "Keep outdoor time to essentials today",
            f"At AQI {aqi}, fine particles can irritate airways, and risk is higher for {who}.", 1)
    if p.kids and bad:
        add("kids", "Move children's play and sports indoors",
            "Children breathe faster relative to body size, so they take in more pollution per kg.", 1)
    if p.has_purifier and aqi > 100:
        add("purifier", "Run the purifier in the room you use most, doors closed",
            "Cleaning one closed room works better than a whole home.", 2)
    elif bad:
        add("diy_filter", "Build a box-fan filter (fan + 4 MERV-13 filters)",
            "A low-cost way to clean one room if you do not own a purifier.", 2)
    if bad:
        add("mask", "Wear a well-fitted N95/FFP2 for any outdoor trip",
            "Fit matters: the mask must seal around nose and cheeks.", 2)
    if aqi > 100:
        add("ventilate", "Air rooms briefly when outdoor AQI is lowest (check the hourly trend)",
            "Winter smog is usually worst early morning and evening.", 3)
    if p.commute in ("car", "two_wheeler") and p.commute_km > 0 and aqi > 100:
        add("commute", "Take metro, bus or a carpool instead of driving alone",
            "Fewer vehicles on the road means less tailpipe pollution and CO2.", 3)
    if p.cooking == "biomass":
        add("cooking", "Switch from wood or dung cooking to LPG or induction",
            "Biomass smoke is a major indoor PM2.5 source.", 2)
    add("no_burn", "Do not burn waste, leaves or firecrackers; report open burning",
        "Open burning adds directly to local PM2.5.", 4)
    add("wet_clean", "Wet-mop instead of dry sweeping",
        "Dry sweeping lifts settled dust back into the air.", 5)
    a.sort(key=lambda x: x["priority"])
    return a[:5]


# CPCB PM2.5 breakpoints (ug/m3 -> index): upper bound, index low, index high
_PM = [(30, 0, 50), (60, 50, 100), (90, 100, 200), (120, 200, 300), (250, 300, 400), (380, 400, 500)]
def pm25_to_aqi(pm: float) -> int:
    """PM2.5 sub-index on the CPCB scale. Official AQI also uses other pollutants, so it can be higher."""
    lo = 0.0
    for hi, i_lo, i_hi in _PM:
        if pm <= hi:
            return round(i_lo + (pm - lo) * (i_hi - i_lo) / (hi - lo))
        lo = hi
    return 500