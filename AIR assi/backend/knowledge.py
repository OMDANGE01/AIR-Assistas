"""Tiny vetted knowledge base. Replace with WHO/CPCB/EPA docs + pgvector for production."""
import re
KB = [
 ("Children outdoors", "When AQI is Very Poor or Severe, keep children indoors and cancel outdoor sports. Ask the school about its air quality policy. Seek medical help for breathlessness, chest pain or persistent cough."),
 ("Masks", "N95/FFP2 respirators work only with a tight seal; beards and loose straps reduce protection. Standard adult N95s are not designed for small children, so ask a pediatrician about child-sized options."),
 ("Ventilation", "Open windows briefly when outdoor AQI is lowest, often early afternoon in winter. Avoid airing at dawn and dusk when smog peaks."),
 ("Box fan filter", "A box fan with four MERV-13 filters taped into a cube is a low-cost room air cleaner. Run it on low to medium for quiet operation."),
 ("Indoor plants", "Houseplants do not clean indoor air meaningfully at home scale. Use filtration and source control instead."),
 ("Cooking", "Biomass (wood, dung) cooking releases heavy PM2.5 indoors. LPG or induction is cleaner. Use the chimney or exhaust fan while cooking."),
 ("Burning", "Burning garbage, leaves or crackers adds directly to local pollution. Report open burning to the local authority."),
 ("Symptoms", "Wheezing, chest tightness, severe breathlessness or fainting need a doctor. This app cannot diagnose conditions."),
 ("Purifier", "Run a purifier in one closed room, keep filters fresh, and size it for the room (check CADR)."),
 ("Cleaning", "Wet-mop and damp-dust rather than dry sweeping, which resuspends dust."),
]
def retrieve(q: str, k: int = 3):
    words = set(re.findall(r"[a-z0-9]+", q.lower()))
    scored = sorted(KB, key=lambda d: -len(words & set(re.findall(r"[a-z0-9]+", (d[0] + " " + d[1]).lower()))))
    return scored[:k]