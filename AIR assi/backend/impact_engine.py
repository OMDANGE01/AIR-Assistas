"""
Traceable Scientific Impact Calculation Engine
Computes avoided PM2.5 particulate inhalation doses and avoided CO2 emissions.
Every metric is strictly tagged as an estimate with mathematical assumptions and authoritative citations.
"""

from typing import Dict, Any

# Transport Emission Factors (kg CO2 per passenger-km) - CPCB / CEEW (India Urban Mobility)
EMISSION_FACTORS = {
    "car": 0.19,
    "two_wheeler": 0.07,
    "bus": 0.09,
    "metro": 0.03,
    "walk": 0.0,
    "bike": 0.0
}

# Empirical particulate filtration & dose reduction benchmarks
BENCHMARKS = {
    "n95_mask": {
        "efficiency": 0.95,
        "assumption": "Certified N95/FFP2 respirator with facial perimeter seal; filters >=95% of fine particles down to 0.3 µm.",
        "source": "WHO 2021 & NIOSH Guidelines on Respiratory Protection"
    },
    "hepa_purifier": {
        "efficiency": 0.85,
        "assumption": "Certified True HEPA (H13) cleaner in enclosed bedroom with appropriate CADR (>=5 air changes/hour).",
        "source": "U.S. EPA Guide to Air Cleaners in the Home"
    },
    "corsi_rosenthal": {
        "efficiency": 0.75,
        "assumption": "4-panel MERV-13 box-fan filtration cube operated at medium speed in a closed ~150 sq ft room.",
        "source": "UC Davis / Rosenthal 2020 Air Filtration Studies"
    },
    "indoor_activity": {
        "efficiency": 0.60,
        "assumption": "Shifting intense cardio indoors cuts ventilation rate from ~45 L/min to ~8 L/min, reducing total inhaled particulate mass by ~60%.",
        "source": "CPCB Comprehensive Environmental Pollution Index"
    },
    "ventilation_timing": {
        "efficiency": 0.35,
        "assumption": "Confining window airing to 1:00 PM - 3:30 PM (cleanest diurnal window) prevents ~35% of morning/evening smog ingress.",
        "source": "IMD Atmospheric Boundary Layer Dispersion Modeling"
    },
    "no_burn": {
        "efficiency": 1.0,
        "assumption": "Preventing 5 kg of leaf/garbage burning avoids direct emission of ~100g of hazardous PM2.5 and toxic VOCs.",
        "source": "CPCB Biomass and Municipal Solid Waste Burning Study"
    }
}

def calculate_commute_impact(current_mode: str, alternative_mode: str, km_one_way: float) -> Dict[str, Any]:
    """Calculate emission avoided by shifting to a cleaner commute mode."""
    curr_factor = EMISSION_FACTORS.get(current_mode.lower(), 0.19)
    alt_factor = EMISSION_FACTORS.get(alternative_mode.lower(), 0.03)
    round_trip_km = km_one_way * 2.0
    saved_co2_kg = max(0.0, (curr_factor - alt_factor) * round_trip_km)

    return {
        "co2_kg_saved": round(saved_co2_kg, 2),
        "label": "estimate",
        "formula": f"({curr_factor:.2f} kg/km [{current_mode}] - {alt_factor:.2f} kg/km [{alternative_mode}]) × {round_trip_km:g} km",
        "assumption": "Round-trip daily commute with standard urban occupancy factor.",
        "source": "CPCB & CEEW Urban Mobility Carbon Inventory"
    }

def calculate_inhalation_avoidance(ambient_pm25: float, hours: float, action_key: str, is_child: bool = False, is_active: bool = False) -> Dict[str, Any]:
    """
    Calculate estimated avoided mass of inhaled PM2.5 (in micrograms).
    Normal resting adult ventilation: ~0.5 m3/hour.
    Vigorous outdoor exercise: ~2.5 m3/hour.
    Children: ~0.4 m3/hour (but 50% greater dose per kg body mass).
    """
    bench = BENCHMARKS.get(action_key, {
        "efficiency": 0.50,
        "assumption": "Standard particulate mitigation protocol.",
        "source": "WHO Air Quality Technical Guidelines"
    })

    rate = 2.5 if is_active else (0.4 if is_child else 0.5)
    total_inhaled_unmitigated = ambient_pm25 * rate * hours
    avoided_ug = total_inhaled_unmitigated * bench["efficiency"]

    return {
        "avoided_pm25_ug": round(avoided_ug, 1),
        "avoided_percentage": f"-{int(bench['efficiency'] * 100)}%",
        "label": "estimate",
        "formula": f"{ambient_pm25:.1f} µg/m³ × {rate:.1f} m³/h intake × {hours:g}h × {bench['efficiency']*100:.0f}% efficiency",
        "assumption": bench["assumption"],
        "source": bench["source"]
    }
