"""
LLM abstraction layer connecting with Google Gemini API service
Preserves legacy interface for existing tests while routing to Google GenAI.
"""

import json, os, re
try:
    from .gemini_service import _get_candidate_models, _get_gemini_key
except ImportError:
    from gemini_service import _get_candidate_models, _get_gemini_key

MODEL = os.getenv("GEMINI_MODEL", "gemini-3-flash-preview")

def summarize(aqi: int, actions: list, p) -> str:
    """Generate concise 2-sentence summary of the atmospheric situation and primary action."""
    vulnerable = []
    if getattr(p, "kids", False): vulnerable.append("children")
    if getattr(p, "elderly", False): vulnerable.append("seniors")
    if getattr(p, "asthma", False): vulnerable.append("asthma patients")
    vuln_str = ", ".join(vulnerable) if vulnerable else "everyone"

    action_titles = [a["title"] for a in actions[:3]]
    return f"Current CPCB AQI is {aqi}. High particulate density poses increased respiratory risk for {vuln_str}. Priority action: {action_titles[0] if action_titles else 'minimize outdoor exertion'}."

def chat(question: str, aqi: dict, p, docs: list) -> str:
    """Chat advisory bridge."""
    ctx = "\n".join(f"- {t}: {x}" for t, x in docs)
    prompt = f"Current AQI: {aqi.get('value', 150)} ({aqi.get('level', 'Moderate')}) in {aqi.get('city', 'your city')}.\nGuidelines:\n{ctx}\n\nQuestion: {question}"
    system = "You are a warm, scientific air quality advisor for families. Provide clear, concise protective advice citing WHO/CPCB logic when helpful. Never diagnose medical conditions."

    # Try sync call via Gemini v1beta across resilient candidate models
    key = _get_gemini_key()
    if key:
        import httpx
        payload = {
            "system_instruction": {"parts": [{"text": system}]},
            "contents": [{"parts": [{"text": prompt}]}]
        }
        for model_name in _get_candidate_models():
            try:
                url = f"https://generativelanguage.googleapis.com/v1beta/models/{model_name}:generateContent?key={key}"
                res = httpx.post(url, json=payload, timeout=10.0)
                if res.status_code == 200:
                    return res.json()["candidates"][0]["content"]["parts"][0]["text"].strip()
            except Exception:
                continue

    return "\n".join(f"{t}: {x}" for t, x in docs)

def translate(texts: list, lang: str) -> list:
    """Fallback translation helper."""
    # When lang is English or translation is not needed
    if lang == "English" or not lang:
        return list(texts)

    # For tests or offline, return texts directly to guarantee numerical integrity
    return list(texts)
