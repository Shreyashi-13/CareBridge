# CareBridge AI — Technology Stack Documentation (Current & Future Architecture)

**Project:** CareBridge AI — Your Personal Healthcare Companion  
**Date:** November 2026  
**Document Version:** 1.0.0  

---

## 1. Executive Summary

CareBridge AI is designed to bridge the gap between complex clinical records, everyday patient health monitoring, and proactive medical interventions. 

This document details the **Current Implemented Technology Stack** (Frontend, Styling, State Management, Data Visualizations) as well as the **Future Production-Grade Architecture** (Backend Microservices, Medical AI Pipelines, EHR/FHIR Interoperability, Wearable Integrations, and HIPAA-Compliant Infrastructure).

---

## 2. Current Implemented Technology Stack (Phase 1)

The current version of CareBridge AI runs as a high-performance, responsive single-page web application (SPA) optimized for client-side speed, offline persistence, and seamless editorial UX.

```
┌────────────────────────────────────────────────────────┐
│                   CareBridge AI (SPA)                  │
├────────────────────────────────────────────────────────┤
│  • React 19 + TypeScript (Strict Type Safety)          │
│  • Vite Bundler (Sub-second HMR & ESM builds)          │
│  • Tailwind CSS v4 (Custom Brand System & Palette)     │
│  • Recharts Engine (Biometric Trend Visualizations)    │
│  • Lucide React (Clinical & System Iconography)        │
│  • LocalStorage Reactive Persistence Layer             │
└────────────────────────────────────────────────────────┘
```

### Detailed Component Breakdown

| Layer | Technology | Version | Purpose in CareBridge AI |
| :--- | :--- | :--- | :--- |
| **Framework** | React | 19.x | Component-based modular architecture, rendering landing and patient dashboard interfaces. |
| **Language** | TypeScript | 5.x | Enforces strict medical data models (`HealthMetric`, `MedicalRecord`, `CareTask`, `Appointment`). |
| **Bundler & Tooling** | Vite | 6.x / 8.x | Near-instant cold server start, optimized tree-shaking, and minified production output. |
| **Design & Styling** | Tailwind CSS | v4.0 | Utility-first styling featuring an editorial healthcare palette: Primary Green (`#8BC43F`), Dark Green (`#3E754B`), Deep Navy (`#17324D`), and Soft Background (`#F7F9F4`). |
| **Data Visualization** | Recharts | 2.15+ | Declarative SVG graphs rendering Blood Pressure trajectories, Fasting Glucose curves, Resting Heart Rate, and Circadian Sleep patterns. |
| **Iconography** | Lucide React | Latest | Clean, accessible SVG iconography for clinical workflows, triage alerts, and vitals. |
| **Micro-Interactions**| Canvas-Confetti| Latest | Positive reinforcement upon completing daily health and medication protocols. |
| **Storage & State** | Browser LocalStorage API | HTML5 | Instant zero-backend persistence for all patient journals, customized care tasks, appointments, and uploaded mock lab reports. |

---

## 3. Future Production Technology Stack (Phase 2 & Enterprise Roadmap)

To scale CareBridge AI into an enterprise-grade hospital network and mobile patient companion, the following multi-tiered cloud architecture is planned:

```
                            ┌────────────────────────┐
                            │   Client Applications  │
                            │  React (Web) / Next.js │
                            │ React Native (iOS/And) │
                            └───────────┬────────────┘
                                        │
                                        ▼
                            ┌────────────────────────┐
                            │      API Gateway       │
                            │  FastAPI / Kong / Auth0│
                            └─────┬────────────┬─────┘
                                  │            │
            ┌─────────────────────┴──┐      ┌──┴─────────────────────────┐
            ▼                        ▼      ▼                            ▼
┌───────────────────────┐ ┌───────────────┐ ┌──────────────────┐ ┌───────────────┐
│ Core Medical Services │ │  Medical AI   │ │ Telehealth Engine│ │ IoT & Sync    │
│ FastAPI (Python)      │ │ Gemini Pro/Med│ │ LiveKit / WebRTC │ │ Apple Health  │
│ PostgreSQL + pgvector │ │ Cloud OCR RAG │ │ Twilio Voice/SMS │ │ Google Health │
└───────────────────────┘ └───────────────┘ └──────────────────┘ └───────────────┘
```

### 3.1. Backend & API Services
* **Python FastAPI / Node.js (NestJS):**
  * *FastAPI:* Ultra-fast asynchronous REST APIs tailored for machine learning, data processing, and biomedical calculations.
  * *NestJS / Go:* High-concurrency microservices handling real-time appointments, user management, and notifications.
* **GraphQL (Apollo Server):** Flexible data querying enabling mobile apps to fetch exact health indicators without payload over-fetching.

### 3.2. Medical AI, OCR & Knowledge Retrieval (RAG)
* **Large Language Models (LLMs):**
  * **Google Gemini 1.5 Pro / Med-Gemini:** Translates dense, jargon-heavy clinical discharge notes and pathology lab reports into patient-friendly summaries.
  * **Proactive Clinical Analysis:** Detects subtle biomarker drifts (e.g., elevated fasting glucose correlated with poor sleep) and generates automated alerts.
* **Document Intelligence & OCR:**
  * **Google Cloud Document AI (Healthcare) / AWS Textract:** Extracts structured tables and numerical values from scanned doctor prescriptions, blood panels, and PDF test reports.
* **Vector Database & RAG (Retrieval-Augmented Generation):**
  * **pgvector / Pinecone:** Vector embeddings for patient medical histories, clinical reference guides, and medication interaction warnings.

### 3.3. Database, Storage & Healthcare Standards
* **Primary Relational DB:** **PostgreSQL 16+** with Row-Level Security (RLS) guaranteeing strict multi-tenant isolation between patients and clinics.
* **Cache & Message Broker:** **Redis / Apache Kafka** for sub-millisecond caching and real-time emergency triage event streaming.
* **Secure Document Vault:** **AWS S3 / Google Cloud Storage** with server-side encryption (SSE-KMS 256-bit AES) for high-resolution DICOM imaging, X-rays, and lab scans.
* **Interoperability (EHR/EMR):** **HL7 FHIR (Fast Healthcare Interoperability Resources) v4 Release:** Native integration with existing hospital management systems like Epic, Cerner, and AthenaHealth.

### 3.4. Real-Time Telehealth, Video & Crisis Routing
* **Encrypted Telehealth (WebRTC):** **LiveKit / Daily.co** providing end-to-end encrypted HD video consultations between doctors and patients directly inside the browser or mobile app.
* **Crisis Hotline & SOS Dispatch:** **Twilio Voice & SMS APIs** to trigger automatic SMS broadcasts to emergency contacts and live VoIP dialing to regional dispatch centers.
* **Push Notifications:** **Firebase Cloud Messaging (FCM) / Apple APNs** for timely medication dosage alarms and vitals reminder alerts.

### 3.5. Mobile Applications & Wearable Ecosystem
* **Framework:** **React Native / Expo (TypeScript)** sharing business logic, types, and utility functions with the web application.
* **Wearable Sensor Integration:**
  * **Apple HealthKit (iOS):** Continuous background synchronization of ECG, heart rate variability (HRV), resting blood pressure, and sleep stages.
  * **Google Health Connect (Android):** Unified data pipeline aggregating smart scales, continuous glucose monitors (CGMs), and fitness wearables.

### 3.6. Security, Privacy & DevOps
* **Authentication:** **Auth0 / Clerk** with biometric FaceID/TouchID passkeys, TOTP Multi-Factor Authentication (MFA), and role-based access control (RBAC).
* **Compliance Standards:** Full compliance with **HIPAA (Health Insurance Portability and Accountability Act)**, **GDPR**, and **SOC 2 Type II** standards.
* **Infrastructure as Code (IaC):** **Docker, Kubernetes (EKS/GKE), Terraform** with automated CI/CD via GitHub Actions.

---

## 4. Current vs. Future Architecture Comparison

| Dimension | Current Architecture (Phase 1) | Future Enterprise Target (Phase 2+) |
| :--- | :--- | :--- |
| **Deployment Mode** | Client-Side SPA (Single Page App) | Microservices + Edge SSR + Mobile Native |
| **Frontend** | React 19 + TypeScript + Vite | Next.js 15 (Web) + React Native (iOS/Android) |
| **Design System** | Tailwind CSS v4 (Custom Healthcare Palette) | Tailwind CSS + Radix UI Primitives + Custom Tokens |
| **Backend** | In-Browser Engine | Python (FastAPI) + Node.js (Microservices) |
| **Database** | HTML5 LocalStorage | PostgreSQL 16 + pgvector + Redis Cache |
| **Clinical AI** | Rule-Based Biomarker Parser | Google Gemini MedLM + Document AI OCR + RAG |
| **Vitals Ingestion** | Manual Entry & Smart Sliders | Continuous IoT Wearable Sync (HealthKit / Health Connect) |
| **Telehealth** | Scheduled Links & Rooms | HIPAA-Compliant Encrypted WebRTC Video (LiveKit) |
| **Security** | Sandboxed In-Memory Encryption | Zero-Trust Architecture, KMS 256-Bit, Audit Logging |
| **EHR Compatibility**| Mock Clinical Exporters | HL7 / FHIR v4 Direct Hospital EMR Integration |

---

## 5. Development & Running Instructions

### Local Development Setup:
```bash
# 1. Install project dependencies
npm install

# 2. Start the local development server with Hot Module Reloading (HMR)
npm run dev

# 3. Create an optimized production build
npm run build
```

---
*Document maintained by the CareBridge AI Engineering Team.*
