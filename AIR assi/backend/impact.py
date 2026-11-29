"""Traceable impact numbers. Factors are INDICATIVE: replace with local data."""
CO2_KG_PER_KM = {"car": 0.19, "two_wheeler": 0.07, "bus": 0.09, "metro": 0.03, "walk": 0.0}

def impact_for(action_id: str, p) -> dict:
    if action_id == "commute":
        saved = (CO2_KG_PER_KM.get(p.commute, 0.19) - CO2_KG_PER_KM["metro"]) * p.commute_km * 2
        return {"text": f"About {saved:.1f} kg CO2 avoided on a {p.commute_km:g} km each-way trip (indicative).",
                "co2_kg": round(saved, 2)}
    table = {
        "mask": "A well-fitted N95/FFP2 filters at least 94-95% of fine particles. A poor fit cuts this sharply.",
        "purifier": "Often lowers PM2.5 in a closed room by roughly half or more; depends on purifier CADR and room size.",
        "diy_filter": "Box-fan filters can reduce room PM2.5 meaningfully; results vary with filter quality.",
        "stay_in": "Less time outdoors means less inhaled PM2.5. Exact benefit depends on indoor air.",
        "kids": "Lower inhaled dose during the hours of highest pollution.",
        "ventilate": "Brief airing at the cleanest hour limits how much smog enters.",
        "cooking": "Removes a major indoor PM2.5 source.",
        "no_burn": "Cuts local PM2.5 and harmful gases for the whole neighborhood.",
        "wet_clean": "Keeps settled dust from becoming airborne again.",
    }
    return {"text": table.get(action_id, ""), "co2_kg": 0}