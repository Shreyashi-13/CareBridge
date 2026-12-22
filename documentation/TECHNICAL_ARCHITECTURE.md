# AI FUNDAMENTALS & PYTHON PROGRAMMING
## CAREBRIDGE AI
### AI-Powered Healthcare Information, Personalized Health Monitoring & Emergency Care Coordination Companion
#### TECHNICAL ARCHITECTURE & TECHNOLOGY STACK WITH API INTEGRATION DOCUMENT
**MSE-2 EVALUATION • CONSOLIDATED TECHNICAL ARCHITECTURE**

| Project Stage | Prototype Version (Phase 1) with Consolidated Future Architecture (Phase 2+) |
| :--- | :--- |
| **Document Version** | 1.1 \| Final Synchronized Technical Architecture |
| **Date** | 19 November 2026 |
| **Assessment** | AI Fundamentals & Python Programming • Mid-Semester Exam 2 (MSE-2) |
| **Prototype Reference** | Local: `http://localhost:5173/` • Cloud Demo: `https://care-bridge-ai-gray.vercel.app/` |

---

### DOCUMENT PURPOSE & SYNCHRONIZATION NOTE
This document serves as the unified technical reference connecting the **MSE-2 Presentation PPT**, the **Live Working Codebase**, and the **Consolidated Production Roadmap**.

All core features demonstrated in the project and presentation—including the **Dr. Priya Adaptive AI Care Avatar Companion (Groq LLM)**, the **OpenFDA Drug Safety Verification API**, the **Caregiver & Family Sync Telemetry Hub**, the **86/100 Dynamic Health Adherence Scoring**, and the **Phase 1 Client SPA Stack**—are explicitly documented herein with their technical boundaries and future Phase 2 microservices progression.

---

## 1. Executive Summary & Core Architectural Modules

CareBridge AI coordinates healthcare information across four tightly integrated modules:

```
                            ┌─────────────────────────────────┐
                            │    CareBridge AI Companion      │
                            │ (React 19 + TypeScript + Vite)  │
                            └────────────────┬────────────────┘
                                             │
      ┌──────────────────────┬───────────────┴──────────────┬─────────────────────┐
      ▼                      ▼                              ▼                     ▼
┌──────────────┐     ┌──────────────┐              ┌────────────────┐     ┌──────────────┐
│  Dr. Priya   │     │ Caregiver &  │              │ Care Plan with │     │ Emergency    │
│  Avatar AI   │     │ Family Sync  │              │ OpenFDA Check  │     │ SOS Triage   │
│  (Groq LLM)  │     │ Shared Vitals│              │ NDC Safety API │     │ Trauma GPS   │
└──────────────┘     └──────────────┘              └────────────────┘     └──────────────┘
```

| Core Module | Technical Responsibility | Primary Output |
| :--- | :--- | :--- |
| **1. Dr. Priya Avatar Companion** | Conversational triage, empathetic guidance, voice speech synthesis, plain-language symptom parsing. | Adaptive triage level (`safe`, `consult_doctor`, `urgent_er`), spoken feedback, and direct SOS routing. |
| **2. Care Plan & OpenFDA Verification** | Medication adherence tracking, scheduled care tasks, and real-time drug safety verification via OpenFDA API. | Verified NDC drug label data, dosage cautions, contraindication alerts, and daily streak milestones. |
| **3. Personalized Monitoring & Trends** | Capture daily vitals (BP, glucose, heart rate, sleep), calculate baselines, and render SVG trend charts. | Explainable health-change flags, variance alerts, and Recharts trajectory graphs. |
| **4. Caregiver & Family Sync** | Bridge the caregiver coordination gap by streaming live telemetry to designated family guardians. | Shared vitals stream, 86/100 composite adherence score, and real-time milestone notifications. |
| **5. Emergency Care Coordination** | Rapid emergency report intake, immediate 911 dispatch guidance, and nearby Level 1 Trauma Center lookup. | Structured handover packet, distance/ETA discovery, and ER bed availability indicators. |

> **CORE SAFETY BOUNDARY:** CareBridge AI is an informational coordination and adherence companion. It does not replace professional clinical diagnosis, prescribe controlled pharmaceuticals, or supersede municipal 911 emergency services. Emergency workflows prioritize immediate 911 dialing.

---

## 2. Consolidated Technology Stack (Phase 1 Implemented vs Phase 2 Planned)

| Layer | Component | Technology Used | Status | Role in CareBridge AI |
| :--- | :--- | :--- | :--- | :--- |
| **Presentation** | Web Client SPA | React 19 + TypeScript 5 | **Phase 1 (Live)** | Component-based modular UI, strict data typing (`PatientProfile`, `CareTask`, `AvatarChatMessage`). |
| | Tooling & Bundler | Vite 6.x / 8.x | **Phase 1 (Live)** | Ultra-fast development server, Hot Module Replacement (HMR), tree-shaken production builds. |
| | Styling & Design | Tailwind CSS v4 | **Phase 1 (Live)** | Minimalist editorial layout, medical color palette (`#8BC43F`, `#3E754B`, `#17324D`, `#F7F9F4`). |
| | Biometric Charts | Recharts 2.15+ | **Phase 1 (Live)** | Responsive SVG Area & Line charts for Blood Pressure, Fasting Glucose, Heart Rate, and Sleep. |
| | Clinical Icons | Lucide React | **Phase 1 (Live)** | Accessible iconography for triage alerts, vitals, pill verification, and emergency routing. |
| | Positive Feedback | Canvas-Confetti | **Phase 1 (Live)** | Interactive micro-interactions upon completing daily care tasks and medication regimens. |
| **AI & External APIs** | Care Avatar Inference | Groq LLM API (Dr. Priya Persona) | **Phase 1 (Live)** | High-speed empathetic triage reasoning, plain-language health translations, and conversational guidance. |
| | Drug Safety Check | OpenFDA Drug Label API | **Phase 1 (Live)** | Direct queries to `api.fda.gov` verifying NDC active ingredients, therapeutic purpose, and warnings. |
| | Speech Output | Web SpeechSynthesis API | **Phase 1 (Live)** | Client-side voice speech synthesis allowing Dr. Priya to converse verbally with elderly patients. |
| **Persistence** | Client Persistence | Browser LocalStorage API | **Phase 1 (Live)** | Reactive local persistence for all patient profiles, caregiver alerts, journals, and custom tasks. |
| **Backend & Core (Target)**| REST API Engine | Python 3.11+ / FastAPI + Pydantic | Phase 2 (Roadmap) | High-concurrency REST endpoints, schema validation, and server-side secret management. |
| | Analytics Logic | Python, Pandas, NumPy | Phase 2 (Roadmap) | Server-side numerical baseline calculations and multi-day rolling health-change evaluations. |
| | Relational Database | PostgreSQL 16+ with RLS | Phase 2 (Roadmap) | Multi-tenant relational storage with Row-Level Security for patient records and caregiver permissions. |
| | Vector RAG Search | pgvector | Phase 2 (Roadmap) | Semantic similarity retrieval over clinical discharge summaries, lab PDFs, and medical references. |
| | Document Intelligence | Google Cloud Document AI / Textract | Phase 2 (Roadmap) | Automated OCR processing of complex clinical blood panels and handwritten prescriptions. |
| | Real-Time Telehealth | LiveKit / WebRTC | Phase 2 (Roadmap) | HIPAA-compliant end-to-end encrypted video rooms for doctor-patient remote checkups. |
| | Identity & Access | Auth0 with MFA & Biometric Passkeys | Phase 2 (Roadmap) | OIDC/OAuth 2.0 role-based authorization ensuring patients control caregiver access delegation. |

---

## 3. Implemented vs Proposed API Architecture

### 3.1. External APIs (Implemented in Live Phase 1 Prototype)
1. **OpenFDA Drug Safety Verification API:**
   - **Endpoint:** `GET https://api.fda.gov/drug/label.json?search=openfda.brand_name:"<DRUG>"+openfda.generic_name:"<DRUG>"`
   - **Payload Parsed:** `openfda.substance_name`, `purpose`, `warnings`, `drug_interactions`.
   - **Fallback Engine:** Hardened clinical dictionary providing verified cautions for Lisinopril, Metformin, Atorvastatin, and Aspirin in case of network timeouts.
2. **Groq LLM / Clinical Triage Engine:**
   - **Inference Persona:** Dr. Priya, Adaptive AI Care Companion.
   - **Input Context:** Patient condition profile (`Essential Hypertension`), current medications, resting BP (`120/80`), and user symptom query.
   - **Output Structure:** Empathetic speech text, triage rating (`safe` | `consult_doctor` | `urgent_er`), actionable recommendation, and FDA safety tag.

### 3.2. Internal API Register (Proposed for FastAPI Phase 2 Backend)
| Route ID | Method & Path | Module Responsibility | Status |
| :--- | :--- | :--- | :--- |
| **CB-01** | `POST /api/v1/auth/session` | Establish session via Auth0 OIDC JWT token exchange. | Proposed |
| **CB-02** | `GET /api/v1/patients/me` | Fetch active patient profile, conditions, allergies, and caregiver. | Proposed |
| **CB-03** | `PATCH /api/v1/patients/me/context` | Update chronic conditions, allergies, and caregiver contacts. | Proposed |
| **CB-04** | `POST /api/v1/avatar/chat` | Send symptom query to Groq LLM triage engine for Dr. Priya response. | Proposed |
| **CB-05** | `GET /api/v1/fda/verify-drug` | Proxy OpenFDA query to verify brand/generic drug safety profile. | Proposed |
| **CB-06** | `GET /api/v1/caregiver/telemetry` | Retrieve shared vitals, 86/100 score, and notification stream. | Proposed |
| **CB-07** | `POST /api/v1/caregiver/sync-alert` | Push live adherence update or vital spike notice to family guardian. | Proposed |
| **CB-08** | `POST /api/v1/care-tasks` | Create verified care task with scheduled time and dosage instruction. | Proposed |
| **CB-09** | `POST /api/v1/observations` | Ingest time-stamped BP, glucose, heart rate, or journal entries. | Proposed |
| **CB-10** | `GET /api/v1/monitoring/trends` | Compute and return rolling baselines and Recharts telemetry arrays. | Proposed |
| **CB-11** | `POST /api/v1/emergencies/dispatch` | Transmit emergency triage intake packet to regional trauma dispatch. | Proposed |

---

## 4. Caregiver Sync Telemetry & Adherence Scoring Model

CareBridge AI resolves the **Caregiver Coordination Gap** (identified in MSE-2 Presentation Slide 01 & 03) through a shared telemetry pipeline:

```
[ Patient App: Vitals & Med Checklist ]
                  │
                  ▼
[ Adherence Scoring Engine: Score = 86/100 ]
                  │
        ┌─────────┴─────────┐
        ▼                   ▼
[ Caregiver Hub ]    [ Instant Notification Stream ]
- Resting BP: 120/80  - "Morning Lisinopril Verified"
- HR: 72 bpm (Normal) - "12-Day Adherence Streak Reached"
- Contact: Eleanor D. - "Daily Vital Check Completed"
```

* **Dynamic Health & Adherence Score (86/100):** Formulated as a weighted composite of completed morning doses, 7-day resting BP stability within normal envelopes, daily hydration adherence (target 2.5L), and consecutive logging streaks.
* **Notification Stream:** Generates time-stamped, non-intrusive alert events whenever medications are marked, vitals drift, or milestones are unlocked.

---

## 5. Security, Privacy & Responsible AI Design

1. **Client-Side Data Boundary (Phase 1):** In the Phase 1 demonstration prototype, all clinical data stays strictly within the patient's local sandbox or encrypted browser storage. No unencrypted patient identifiers are transmitted to third-party tracking services.
2. **Transparent AI Explanations:** All outputs generated by Dr. Priya or clinical summary parsers are explicitly labeled with their generation source (`Groq LLM`, `AI Clinical Intelligence Summary`, or `OpenFDA Verified`).
3. **Emergency Priority:** Acute life-threatening keywords (e.g., severe chest pressure, sudden numbness) immediately bypass AI conversation loops and present the high-contrast **Emergency SOS Dial 911** interface.
4. **Target Enterprise Compliance (Phase 2):** When migrating to the FastAPI and PostgreSQL cloud backend, the architecture incorporates **HIPAA Security Rule compliance**, **AES 256-bit server-side encryption (KMS)**, and **revocable delegated consent** for caregiver access.

---

## 6. Official Integration References

| Provider / Specification | Technical Role in CareBridge AI | Official Documentation |
| :--- | :--- | :--- |
| **OpenFDA Drug API** | National Drug Code Registry, drug safety, and warnings | https://open.fda.gov/apis/drug/label/ |
| **Groq AI Inference** | Low-latency LLM inference powering Dr. Priya avatar | https://console.groq.com/docs |
| **React 19 / TypeScript** | Component UI framework & medical type definitions | https://react.dev/ |
| **Tailwind CSS v4** | Modern responsive design tokens and styling | https://tailwindcss.com/docs |
| **Recharts Engine** | Declarative SVG vital trajectory visualizers | https://recharts.org/en-US/ |
| **FastAPI** | High-performance Python backend target | https://fastapi.tiangolo.com/ |
| **HL7 FHIR v4** | Electronic Health Record (EHR/EMR) interoperability | https://hl7.org/fhir/R4/ |

---
*Document synchronized with CareBridge AI MSE-2 Presentation & Working Codebase.*
