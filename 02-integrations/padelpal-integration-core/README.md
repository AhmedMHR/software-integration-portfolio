# PadelPal — Production Integration Core

## Overview
PadelPal is a full-stack venue and athletic court management platform. This directory highlights the mission-critical **systems integration, OAuth2 lifecycles, real-time database transactions, and error observability** implementations.

---

## 🏗 Key Integration Subsystems

### 1. Google Calendar API Integration (`googleCalendarService.ts`)
* **OAuth 2.0 Offline Lifecycle:** Implements offline refresh token persistence per venue, handling automated token refresh without requiring administrative re-authentication.
* **Two-Way Synchronization:** Maps match bookings directly into Google Workspace / Calendar instances with timezone awareness (`Africa/Cairo`).
* **Fault-Tolerant Execution:** Non-blocking error containment to ensure database reservations succeed even during temporary Google API degradation.

### 2. Observability & Telemetry (`telemetryInstrumentation.ts`)
* **Distributed Sentry Instrumentation:** Captures edge runtime and client-side exceptions.
* **PII & Data Scrubbing:** Automatically scrubs payment tokens, card numbers, and passwords from telemetry traces before egress.
* **Contextual Tagging:** Attaches custom integration tags (`integration.service`, `venue_id`) for rapid incident triage.

### 3. ACID-Compliant Transaction Management (`transactionManager.ts`)
* **Atomic Split-Billing:** Employs Firestore transactions (`runTransaction`) with optimistic locking to prevent race conditions during multi-user wallet deductions and court slot reservations.

---

## 🛠 Tech Stack
* **Language:** TypeScript
* **APIs:** Google Calendar REST API v3, Google OAuth2
* **Cloud & DB:** Firebase Authentication, Cloud Firestore, Firebase Storage
* **Observability:** Sentry Next.js SDK
