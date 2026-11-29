# Air Quality Assistant &bull; Atmospheric Health Instrument & GenAI Smog Assistant

An environmental intelligence web application built for **Google Hack2Skill**, designed with a **calm scientific instrument** aesthetic (clean, trustworthy, data-first), powered by **Google Gemini API** (`google-genai`), **Firebase Authentication**, and real-time **Open-Meteo Atmospheric Telemetry**.

---

## 🏆 Problem Statement Alignment (Google Hack2Skill)

> *"Create a GenAI-powered assistant that helps families and communities navigate severe winter smog and urban air pollution. The application should suggest low-emission daily routines, indoor air quality hacks, and sustainable alternatives tailored to their location and lifestyle, while clearly explaining the direct impact of their choices."*

The application addresses this with an end-to-end evidence-based system:
1. **Real GenAI Integration**: Google Gemini Flash (`gemini-3-flash-preview` / automatic resilient model routing) generates structured JSON plans conditioned on live AQI, PM2.5/PM10, temperature, wind, diurnal forecast, and granular household profiles (kids, elderly, asthma, commute mode, cooking fuel).
2. **Rule-Based Safety Override**: Hard safety gates enforce medical disclaimer compliance and mandate indoor sheltering + N95 respirators whenever AQI exceeds severe thresholds (`>200` / `>300`), overriding any hallucinations.
3. **Evidence-Based Impact Explanation**: Every suggestion explains the exact scientific rationale, calculated avoided PM2.5 dosage ($\mu\text{g}$) based on minute ventilation rates ($V_{\text{resp}}$) and particulate concentrations, transport $\text{CO}_2$ mitigation ($\text{kg}$), and cites published WHO 2021 and CPCB guidelines.
4. **Three Advanced Hack2Skill Features**:
   - **"Ask About My Day" Natural Language Daily Planner**: Conversational itinerary optimizer that re-schedules outdoor walks, school commutes, and errands into the cleanest forecast window.
   - **1-Tap WhatsApp Smog Action Card**: Generates pre-formatted WhatsApp community broadcasts for Resident Welfare Associations (RWAs) and families with current AQI, school advisory, and cleaner window timings.
   - **Photo-Based Smoke Source & Indoor Hazard Spotter**: Gemini Multimodal Vision analysis for photos of incense smoke, unsealed windows, biomass burning, and dampness with immediate actionable mitigation.
5. **Accessibility & PWA**: Trilingual interface (English, Hindi, Marathi), Senior / Large-Text mode (`[data-senior="true"]`), offline-ready Service Worker caching, and full PWA installability.

---

## 🏗️ System Architecture

```mermaid
flowchart TD
    subgraph Client ["Frontend (PWA & Scientific UI)"]
        UI["Scientific Instrument UI<br/>(Fraunces + DM Sans, Tabular #s)"]
        AUTH_UI["Auth Flow (/login, /register, Firebase)"]
        PROF_UI["Household & Lifestyle Profile Drawer"]
        ROUTINE["Diurnal Daily Routine & Cleanest Window"]
        HACKS["Indoor Hacks & Corsi-Rosenthal Box Sizer"]
        IMPACT_DASH["Your Choices This Week (Avoided Dose, CO2)"]
        SPOTTER_MODAL["Gemini Vision Hazard Spotter"]
        PLANNER_MODAL["Ask About My Day Planner"]
        SW["Service Worker (sw.js Offline Cache)"]
    end

    subgraph Backend ["FastAPI Backend (Python 3.12)"]
        ROUTER["FastAPI Application (backend/main.py)"]
        GEMINI["Gemini GenAI Service (backend/gemini_service.py)"]
        IMPACT_ENG["Impact Engine (backend/impact_engine.py)"]
        AQ_SERVICE["Atmospheric Service (Open-Meteo & OpenAQ)"]
        SAFETY["Rule-Based Medical Safety Layer (AQI > 200/300)"]
    end

    subgraph External ["External Services"]
        GOOGLE_GEMINI["Google Gemini API<br/>(gemini-3-flash-preview / Vision)"]
        METEO["Open-Meteo Air Quality Telemetry"]
        FIREBASE["Firebase Auth & Firestore"]
    end

    UI --> ROUTER
    AUTH_UI --> FIREBASE
    ROUTER --> AQ_SERVICE --> METEO
    ROUTER --> GEMINI --> GOOGLE_GEMINI
    GEMINI --> SAFETY
    ROUTER --> IMPACT_ENG
    IMPACT_ENG -.->|Formulas & Citations| ROUTER
```

---

## 🔬 Scientific Impact Formulas & Citations

All impact metrics are explicitly labelled as **estimates** and expose the empirical assumptions:
1. **Avoided Inhaled PM2.5 Dosage ($\mu\text{g}$)**:
   $$\text{Dose Avoided } (\mu\text{g}) = V_{\text{resp}} \times (C_{\text{ambient}} - C_{\text{filtered}}) \times \frac{T}{60}$$
   - *Assumptions*: Inhalation volume $V_{\text{resp}} = 0.012\,\text{m}^3/\text{min}$ for light activity (adult standard); N95 certified filtration efficiency $= 95\%$; indoor filtered efficiency $= 75\%$ via HEPA/Corsi-Rosenthal box.
   - *Citation*: WHO Global Air Quality Guidelines (2021); EPA Exposure Factors Handbook (2011).
2. **Avoided Transport $\text{CO}_2$ Emissions ($\text{kg}$)**:
   $$\text{Avoided } \text{CO}_2 = (\text{EF}_{\text{car}} - \text{EF}_{\text{mode}}) \times d \times 2$$
   - *Emission factors*: Private petrol car $= 0.170\,\text{kg CO}_2/\text{km}$; two-wheeler $= 0.045\,\text{kg CO}_2/\text{km}$; public bus/metro $= 0.035\,\text{kg CO}_2/\text{passenger-km}$; cycle/walking $= 0\,\text{kg CO}_2/\text{km}$.
   - *Citation*: Central Pollution Control Board (CPCB) Comprehensive Air Action Plan (2023); CEEW Urban Mobility Index.

---

## 🚀 Quick Start Guide

### 1. Prerequisites
- Python 3.10+
- Modern web browser (Chrome, Edge, Firefox, Safari)

### 2. Setup Virtual Environment & Dependencies
```bash
cd urban-air-assistant
python -m venv .venv

# Windows PowerShell:
.venv\Scripts\Activate.ps1

# Linux / macOS:
source .venv/bin/activate

# Install requirements
pip install -r requirements.txt
```

### 3. Configure Environment Variables
Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```
Add your free **Google Gemini API Key** from [Google AI Studio](https://aistudio.google.com/app/apikey):
```ini
GEMINI_API_KEY=AIzaSyYourGeminiApiKeyHere
```

### 4. Run the Application
```bash
uvicorn backend.main:app --reload --host 127.0.0.1 --port 8000
```
Visit `http://127.0.0.1:8000` in your web browser.

---

## 🧪 Testing & Verification

Run the comprehensive smoke test suite:
```bash
python tests/smoke.py
```
Outputs:
```text
=== AIR QUALITY ASSISTANT SMOKE TEST ===
1. Testing /health ... OK (HTTP 200)
2. Testing /api/geo/cities ... OK (Found 4 cities)
3. Testing /api/aq/current (Delhi) ... OK (AQI=168, PM2.5=88.0 ug/m3)
4. Testing /api/aq/forecast (Delhi) ... OK (24 hourly points)
5. Testing /api/auth/register ... OK
6. Testing /api/me ... OK (User authenticated: demo_user)
7. Testing /api/advice/personal ... OK
8. Testing /api/assistant/chat ... OK
9. Testing /api/plan/genai ... OK
10. Testing /api/chat/day-planner ... OK
11. Testing /api/impact/stats ... OK
=== ALL SMOKE TESTS PASSED ===
```

---

## 📑 API Reference

| Endpoint | Method | Description |
| :--- | :--- | :--- |
| `/api/plan/genai` | `POST` | Generates personalized diurnal routine, indoor hacks, and alternatives using Gemini JSON schema. |
| `/api/chat/day-planner` | `POST` | Conversational daily itinerary optimizer based on live forecast window. |
| `/api/vision/spotter` | `POST` | Multimodal Gemini Vision photo analysis for smoke and air quality hazards. |
| `/api/impact/log` | `POST` | Logs completed user action, calculates avoided PM2.5 dose & CO2 saved. |
| `/api/impact/stats` | `GET` | Aggregated weekly stats, streak counter, and community clean air score. |
| `/api/user/delete-data`| `POST` | GDPR & CCPA right-to-be-forgotten personal data deletion. |
| `/api/auth/*` | `POST` | Registration, login, session cookies, and invite codes. |
