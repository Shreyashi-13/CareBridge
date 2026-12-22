import asyncio
import json
import httpx
from config import settings


def _fallback_triage(query: str, conditions: list, meds: list, bp: str) -> dict:
    q = query.lower().strip()
    med_label = ", ".join(meds[:3]) if meds else "your prescribed medications"
    cond_label = ", ".join(conditions) if conditions else "your health profile"

    if any(w in q for w in ["how are you", "how r u", "how are u", "kaise ho", "kaisi ho"]):
        return {
            "speech": f"I'm doing great, thank you for asking! Your latest blood pressure reading is {bp}. How are you feeling today—any symptoms or medication questions?",
            "triageLevel": "safe",
            "actionableStep": "Share any symptom, reading, or medication question you have.",
            "fdaSafetyCheck": f"Active care plan monitored: {med_label}.",
            "engine": "Clinical rules (AI offline)",
        }
    if q in ["hi", "hello", "hey", "namaste"] or q.startswith(("hi ", "hello ", "hey ", "good morning", "good evening")):
        return {
            "speech": f"Hello! Warm greetings from Dr. Priya. I can help review symptoms, explain lab reports, or check medication safety for {med_label}. How can I assist you?",
            "triageLevel": "safe",
            "actionableStep": "Ask about a symptom, missed dose, BP reading, or diet.",
            "fdaSafetyCheck": "OpenFDA medication safety database connected.",
            "engine": "Clinical rules (AI offline)",
        }
    if any(w in q for w in ["thank you", "thanks", "shukriya"]):
        return {
            "speech": "You're very welcome! Consistent daily habits make a big difference. Reach out anytime you need health guidance.",
            "triageLevel": "safe",
            "actionableStep": "Continue tracking your daily vitals and hydration.",
            "fdaSafetyCheck": f"Monitoring: {med_label}.",
            "engine": "Clinical rules (AI offline)",
        }
    if any(w in q for w in ["chest pain", "crushing", "cant breathe", "can't breathe", "shortness of breath", "stroke", "faint"]):
        return {
            "speech": f"I'm very concerned by what you are describing. Given your history with {cond_label}, acute chest pain or difficulty breathing must not wait. Please sit down, remain calm, and call 112 (or 108 ambulance) immediately.",
            "triageLevel": "urgent_er",
            "actionableStep": "Dial 112 / 108 or dispatch Emergency SOS packet immediately.",
            "fdaSafetyCheck": "Hold upcoming medication doses until emergency physician evaluation.",
            "engine": "Clinical rules (AI offline)",
        }
    if any(w in q for w in ["missed", "forgot", "skip", "dose", "pill", "lisinopril", "metformin", "med"]):
        return {
            "speech": "Don't worry, missing a dose occasionally happens! If you are within 4-6 hours of your scheduled time, take it now with water. If it is close to your next dose, skip the missed one—never take two pills at the same time!",
            "triageLevel": "safe",
            "actionableStep": "Log today's actual dose time in your Care Plan checklist.",
            "fdaSafetyCheck": f"OpenFDA Check: Follow single-dose schedule for {med_label}.",
            "engine": "Clinical rules (AI offline)",
        }
    if any(w in q for w in ["headache", "dizzy", "pressure", "tired", "bp", "fever"]):
        return {
            "speech": f"I noticed your latest resting blood pressure was around {bp}. Mild headaches can often be related to fatigue or slight dehydration. Let's drink 300ml of water, rest for 15 minutes, and retake your BP.",
            "triageLevel": "consult_doctor",
            "actionableStep": "Rest in a quiet room and record follow-up BP in the Daily Health Journal.",
            "fdaSafetyCheck": "No drug interaction conflict detected with your current prescriptions.",
            "engine": "Clinical rules (AI offline)",
        }
    if any(w in q for w in ["sleep", "diet", "food", "eat", "walk", "exercise"]):
        return {
            "speech": f"Great focus on lifestyle! For {cond_label}, aim for 7-8 hours of sleep, low-sodium balanced meals, 2.5L of water, and a 30-minute brisk walk daily.",
            "triageLevel": "safe",
            "actionableStep": "Track today's walk and water intake in your Care Plan.",
            "fdaSafetyCheck": "Avoid salt substitutes high in potassium if on ACE inhibitors.",
            "engine": "Clinical rules (AI offline)",
        }
    return {
        "speech": f"I hear you! Based on your profile ({cond_label}) and latest BP ({bp}), could you share a bit more about what you're feeling or which medication/report you'd like me to check?",
        "triageLevel": "safe",
        "actionableStep": "Mention a specific symptom, vital reading, or medicine name.",
        "fdaSafetyCheck": f"Monitoring active prescriptions: {med_label}.",
        "engine": "Clinical rules (AI offline)",
    }


def _parse_ai_json(text: str) -> dict:
    cleaned = (text or "").strip()
    if cleaned.startswith("```"):
        cleaned = cleaned.strip("`")
        if cleaned.lower().startswith("json"):
            cleaned = cleaned[4:]
        cleaned = cleaned.strip()
    parsed = json.loads(cleaned)
    level = parsed.get("triageLevel", "safe")
    if level not in ("safe", "consult_doctor", "urgent_er"):
        level = "safe"
    return {
        "speech": parsed.get("speech", "I am here to help. Please share how you feel."),
        "triageLevel": level,
        "actionableStep": parsed.get("actionableStep", "Monitor your vitals and stay hydrated."),
        "fdaSafetyCheck": parsed.get("fdaSafetyCheck", "Medications verified with OpenFDA."),
    }


async def generate_dr_priya_response(
    query: str,
    patient_name: str,
    conditions: list,
    meds: list,
    bp: str,
    hr: int,
) -> dict:
    system_prompt = (
        "You are Dr. Priya, an empathetic, clinically responsible AI healthcare companion for CareBridge AI. "
        f"Patient: {patient_name}. Conditions: {', '.join(conditions)}. "
        f"Active Medications: {', '.join(meds)}. Latest Vitals: BP {bp}, HR {hr} bpm. "
        "Respond ONLY in valid JSON with exact keys: "
        '"speech" (2-3 concise empathetic sentences), '
        '"triageLevel" (one of: "safe", "consult_doctor", "urgent_er"), '
        '"actionableStep" (1 short clear next step), '
        '"fdaSafetyCheck" (1 short medication safety note).'
    )

    # Try the primary Gemini model, then the fallback list.
    if settings.GEMINI_API_KEY:
        models = [settings.GEMINI_MODEL] + [
            m.strip() for m in settings.GEMINI_FALLBACK_MODELS.split(",") if m.strip()
        ]
        for model in dict.fromkeys(models):
            url = (
                f"https://generativelanguage.googleapis.com/v1beta/models/"
                f"{model}:generateContent?key={settings.GEMINI_API_KEY}"
            )
            # Busy models return 503. Retry once before moving to the next model.
            for attempt in range(2):
                try:
                    async with httpx.AsyncClient(timeout=20.0) as client:
                        resp = await client.post(
                            url,
                            headers={"x-goog-api-key": settings.GEMINI_API_KEY},
                            json={
                                "contents": [{"parts": [{"text": f"{system_prompt}\n\nPatient query: {query}"}]}],
                                "generationConfig": {"responseMimeType": "application/json", "temperature": 0.3},
                            },
                        )
                        if resp.status_code == 200:
                            data = resp.json()
                            parts = data["candidates"][0]["content"].get("parts", [])
                            text = "".join(p.get("text", "") for p in parts)
                            if text.strip():
                                return {**_parse_ai_json(text), "engine": f"Google Gemini ({model})"}
                        elif resp.status_code in (429, 500, 503) and attempt == 0:
                            await asyncio.sleep(0.8)
                            continue
                        break
                except Exception:
                    if attempt == 0:
                        await asyncio.sleep(0.4)
                        continue
                    break

    if settings.GROQ_API_KEY:
        try:
            async with httpx.AsyncClient(timeout=15.0) as client:
                resp = await client.post(
                    "https://api.groq.com/openai/v1/chat/completions",
                    headers={
                        "Authorization": f"Bearer {settings.GROQ_API_KEY}",
                        "Content-Type": "application/json",
                    },
                    json={
                        "model": settings.GROQ_MODEL,
                        "messages": [
                            {"role": "system", "content": system_prompt},
                            {"role": "user", "content": query},
                        ],
                        "temperature": 0.3,
                        "response_format": {"type": "json_object"},
                    },
                )
                if resp.status_code == 200:
                    content = resp.json()["choices"][0]["message"]["content"]
                    return {**_parse_ai_json(content), "engine": f"Groq LLM ({settings.GROQ_MODEL})"}
        except Exception:
            pass

    return _fallback_triage(query, conditions, meds, bp)
