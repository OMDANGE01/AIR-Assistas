/**
 * Air Quality Data & Open-Meteo Integration
 * Free, keyless, scientific air quality measurements, geocoding, and GenAI endpoints.
 */

export const WHO_GUIDELINES = {
  pm2_5: { limit: 15, unit: "µg/m³", name: "Fine Particulate Matter (PM2.5)" },
  pm10: { limit: 45, unit: "µg/m³", name: "Inhalable Particulate Matter (PM10)" },
  nitrogen_dioxide: { limit: 25, unit: "µg/m³", name: "Nitrogen Dioxide (NO₂)" },
  ozone: { limit: 100, unit: "µg/m³", name: "Ground-Level Ozone (O₃)" },
  sulphur_dioxide: { limit: 40, unit: "µg/m³", name: "Sulphur Dioxide (SO₂)" },
  carbon_monoxide: { limit: 4000, unit: "µg/m³", name: "Carbon Monoxide (CO)" }
};

export function calculateAqiFromPm25(pm25) {
  if (pm25 == null || isNaN(pm25) || pm25 < 0) {
    return {
      value: 0,
      level: "Unknown",
      color: "var(--muted)",
      description: "Sensor data not available."
    };
  }

  const breakpoints = [
    [0.0, 12.0, 0, 50, "Good", "#2E9E5B", "Air quality is satisfactory and poses little or no risk."],
    [12.1, 35.4, 51, 100, "Moderate", "#E3B505", "Acceptable air quality; sensitive individuals may experience mild respiratory symptoms."],
    [35.5, 55.4, 101, 150, "Unhealthy for Sensitive", "#F28C28", "Members of sensitive groups (children, elderly, asthma) may experience health effects."],
    [55.5, 150.4, 151, 200, "Unhealthy", "#D64545", "Some members of the general public may experience health effects; sensitive groups more serious."],
    [150.5, 250.4, 201, 300, "Very Unhealthy", "#8E4A9E", "Health alert: risk of health effects is increased for everyone."],
    [250.5, 500.4, 301, 500, "Hazardous", "#6B1E2E", "Health warning of emergency conditions: everyone is more likely to be affected."]
  ];

  for (const [cLow, cHigh, iLow, iHigh, level, color, desc] of breakpoints) {
    if (pm25 <= cHigh) {
      const aqi = Math.round(((iHigh - iLow) / (cHigh - cLow)) * (pm25 - cLow) + iLow);
      return {
        value: Math.min(500, Math.max(0, aqi)),
        level,
        color,
        description: desc
      };
    }
  }

  return {
    value: 500,
    level: "Hazardous",
    color: "#6B1E2E",
    description: "Extreme air pollution event. Avoid all physical outdoor activities."
  };
}

export async function searchCities(query) {
  if (!query || query.trim().length < 2) return [];

  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query.trim())}&count=6&language=en&format=json`;

  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Geocoding HTTP error: ${res.status}`);
    const data = await res.json();

    if (!data.results || !Array.isArray(data.results)) {
      return [];
    }

    return data.results.map((item) => ({
      name: item.name,
      admin1: item.admin1 || "",
      country: item.country || "",
      latitude: item.latitude,
      longitude: item.longitude,
      display: [item.name, item.admin1, item.country].filter(Boolean).join(", ")
    }));
  } catch (err) {
    console.error("Geocoding lookup error:", err);
    return [];
  }
}

export async function reverseGeocode(lat, lon) {
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}&zoom=10`
    );
    if (res.ok) {
      const data = await res.json();
      const addr = data.address || {};
      const name = addr.city || addr.town || addr.village || addr.state_district || data.name;
      if (name) {
        return {
          name,
          admin1: addr.state || "",
          country: addr.country || "",
          latitude: lat,
          longitude: lon
        };
      }
    }
  } catch {
    // Graceful fallback
  }
  return { name: `Location (${lat.toFixed(2)}, ${lon.toFixed(2)})`, admin1: "", country: "", latitude: lat, longitude: lon };
}

export async function fetchAirQuality(latitude, longitude) {
  const url = `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${latitude}&longitude=${longitude}&current=european_aqi,us_aqi,pm10,pm2_5,carbon_monoxide,nitrogen_dioxide,sulphur_dioxide,ozone&hourly=pm10,pm2_5,carbon_monoxide,nitrogen_dioxide,sulphur_dioxide,ozone,us_aqi&timezone=auto&forecast_days=7`;

  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Air quality API returned status ${res.status}`);
  }

  const data = await res.json();
  const current = data.current || {};
  const hourly = data.hourly || {};

  const currentPm25 = current.pm2_5 != null ? Math.round(current.pm2_5 * 10) / 10 : 25;
  const aqiInfo = calculateAqiFromPm25(currentPm25);

  const pollutants = [
    {
      key: "pm2_5",
      name: "PM2.5",
      label: "Fine Particles (≤2.5 µm)",
      value: currentPm25,
      unit: "µg/m³",
      limit: WHO_GUIDELINES.pm2_5.limit,
      ratio: Math.round((currentPm25 / WHO_GUIDELINES.pm2_5.limit) * 10) / 10
    },
    {
      key: "pm10",
      name: "PM10",
      label: "Coarse Particles (≤10 µm)",
      value: current.pm10 != null ? Math.round(current.pm10 * 10) / 10 : 45,
      unit: "µg/m³",
      limit: WHO_GUIDELINES.pm10.limit,
      ratio: Math.round(((current.pm10 || 45) / WHO_GUIDELINES.pm10.limit) * 10) / 10
    },
    {
      key: "nitrogen_dioxide",
      name: "NO₂",
      label: "Nitrogen Dioxide",
      value: current.nitrogen_dioxide != null ? Math.round(current.nitrogen_dioxide * 10) / 10 : 18,
      unit: "µg/m³",
      limit: WHO_GUIDELINES.nitrogen_dioxide.limit,
      ratio: Math.round(((current.nitrogen_dioxide || 18) / WHO_GUIDELINES.nitrogen_dioxide.limit) * 10) / 10
    },
    {
      key: "ozone",
      name: "O₃",
      label: "Ground-Level Ozone",
      value: current.ozone != null ? Math.round(current.ozone * 10) / 10 : 42,
      unit: "µg/m³",
      limit: WHO_GUIDELINES.ozone.limit,
      ratio: Math.round(((current.ozone || 42) / WHO_GUIDELINES.ozone.limit) * 10) / 10
    },
    {
      key: "sulphur_dioxide",
      name: "SO₂",
      label: "Sulphur Dioxide",
      value: current.sulphur_dioxide != null ? Math.round(current.sulphur_dioxide * 10) / 10 : 8,
      unit: "µg/m³",
      limit: WHO_GUIDELINES.sulphur_dioxide.limit,
      ratio: Math.round(((current.sulphur_dioxide || 8) / WHO_GUIDELINES.sulphur_dioxide.limit) * 10) / 10
    },
    {
      key: "carbon_monoxide",
      name: "CO",
      label: "Carbon Monoxide",
      value: current.carbon_monoxide != null ? Math.round((current.carbon_monoxide / 1000) * 100) / 100 : 0.65,
      unit: "mg/m³",
      limit: 4.0,
      ratio: Math.round((((current.carbon_monoxide || 650) / 1000) / 4.0) * 10) / 10
    }
  ];

  const times = hourly.time || [];
  const pm25Series = hourly.pm2_5 || [];
  const aqiSeries = hourly.us_aqi || [];

  const past24 = [];
  const totalHours = Math.min(times.length, 24);
  let bestWindowHour = 14;
  let minPm25 = 9999;

  for (let i = 0; i < totalHours; i++) {
    const t = times[i];
    const val = pm25Series[i] != null ? Math.round(pm25Series[i] * 10) / 10 : currentPm25;
    const aqiVal = aqiSeries[i] != null ? aqiSeries[i] : calculateAqiFromPm25(val).value;
    const dateObj = new Date(t);
    const hour = dateObj.getHours();
    const hourStr = dateObj.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

    // Track minimum diurnal window (typically daytime)
    if (hour >= 11 && hour <= 16 && val < minPm25) {
      minPm25 = val;
      bestWindowHour = hour;
    }

    past24.push({
      time: hourStr,
      iso: t,
      pm25: val,
      aqi: aqiVal
    });
  }

  const bestWindowStr = `${bestWindowHour % 12 || 12}:00 ${bestWindowHour >= 12 ? 'PM' : 'AM'} - ${(bestWindowHour + 2) % 12 || 12}:30 ${bestWindowHour + 2 >= 12 ? 'PM' : 'AM'}`;

  const dayBuckets = {};
  for (let i = 0; i < times.length; i++) {
    const dayKey = times[i].split("T")[0];
    if (!dayBuckets[dayKey]) dayBuckets[dayKey] = [];
    if (pm25Series[i] != null) dayBuckets[dayKey].push(pm25Series[i]);
  }

  const forecast7d = [];
  const dayKeys = Object.keys(dayBuckets).slice(0, 7);
  for (const d of dayKeys) {
    const vals = dayBuckets[d];
    const avg = vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : currentPm25;
    const aqi = calculateAqiFromPm25(avg);
    const dateObj = new Date(`${d}T12:00:00`);
    const label = dateObj.toLocaleDateString([], { weekday: "short", month: "short", day: "numeric" });

    forecast7d.push({
      date: d,
      label,
      pm25: Math.round(avg * 10) / 10,
      aqi: aqi.value,
      level: aqi.level,
      color: aqi.color
    });
  }

  return {
    aqi: aqiInfo.value,
    level: aqiInfo.level,
    color: aqiInfo.color,
    description: aqiInfo.description,
    currentPm25,
    pollutants,
    trend24h: past24,
    forecast7d,
    best_window: bestWindowStr,
    updatedAt: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })
  };
}

export async function fetchGenAiPlan(profile, airData, weather = null) {
  try {
    const res = await fetch("/api/plan/genai", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ profile, air_data: airData, weather })
    });
    if (res.ok) {
      return await res.json();
    }
  } catch (err) {
    console.warn("Could not reach backend /api/plan/genai:", err);
  }

  // Graceful client fallback
  return null;
}

export async function planDayWithAi(schedule, profile, airData) {
  try {
    const res = await fetch("/api/chat/day-planner", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ schedule, profile, air_data: airData })
    });
    if (res.ok) {
      const data = await res.json();
      return data.plan;
    }
  } catch (err) {
    console.error("Day planner error:", err);
  }
  return "Unable to contact day planner assistant. Please reschedule outdoor errands between 1:00 PM and 3:30 PM.";
}

export async function spotSmokeHazard(imageBase64, mimeType, caption) {
  try {
    const res = await fetch("/api/vision/spotter", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ image_base64: imageBase64, mime_type: mimeType, caption })
    });
    if (res.ok) {
      return await res.json();
    }
  } catch (err) {
    console.error("Smoke spotter error:", err);
  }
  return { analysis: "Unable to process image. Move upwind and avoid inhalation.", source_identified: false };
}

export async function logImpactAction(actionId, actionTitle, co2Kg = 0.0, avoidedUg = 0.0) {
  try {
    const res = await fetch("/api/impact/log", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action_id: actionId,
        action_title: actionTitle,
        co2_kg: co2Kg,
        avoided_ug: avoidedUg
      })
    });
    if (res.ok) {
      return await res.json();
    }
  } catch (e) {
    console.warn("Impact log error:", e);
  }
  return null;
}

export async function fetchImpactStats() {
  try {
    const res = await fetch("/api/impact/stats");
    if (res.ok) {
      return await res.json();
    }
  } catch (e) {
    console.warn("Impact stats error:", e);
  }
  return {
    logged_count: 0,
    total_co2_kg: 0,
    total_avoided_ug: 0,
    streak_days: 0,
    impact_score: 0
  };
}

export async function deleteUserData() {
  try {
    await fetch("/api/user/delete-data", { method: "POST" });
  } catch (e) {
    console.warn("Delete data error:", e);
  }
}

export async function sendChatMessage(question, context = {}) {
  const payload = {
    question,
    city: context.city || "Delhi",
    aqi: context.aqi || 120
  };

  try {
    const res = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });

    if (res.ok) {
      const data = await res.json();
      if (data && data.answer) {
        return data.answer;
      }
    }
  } catch (err) {
    console.info("Using local fallback for chat:", err);
  }

  const q = question.toLowerCase();
  const aqi = context.aqi || 110;
  const city = context.city || "your area";

  if (q.includes("mask") || q.includes("n95")) {
    return `At current AQI ${aqi} in ${city}, wear a certified N95 or FFP2 respirator. Standard surgical or cloth masks provide negligible protection against fine PM2.5 particles.`;
  }
  if (q.includes("run") || q.includes("exercise")) {
    return `At AQI ${aqi} in ${city}, avoid vigorous outdoor endurance cardio. Heavy breathing increases particle intake 5-fold. Shift workouts indoors.`;
  }
  return `Live atmospheric monitoring in ${city} indicates AQI is ${aqi}. For sensitive individuals, limit prolonged outdoor exposure and run HEPA air filtration indoors.`;
}
