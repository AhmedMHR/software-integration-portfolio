# Ahmed Mahran — Software Integration & Support Engineering Portfolio

Senior Support Analyst & Systems Integration Engineer with extensive experience in distributed database diagnostics, client-workstation troubleshooting, API middleware integrations, and automated support tooling.

---

## 🛠 Core Technical Competencies

| Domain | Technologies & Methodologies |
| :--- | :--- |
| **API & Middleware Integrations** | RESTful APIs, OAuth 2.0 (Offline Flow), Webhooks, Google Workspace APIs, Firebase Services |
| **Systems & Diagnostics** | macOS/Linux Daemons, TCP/IP, DNS, Firewall Routing, Socket Debugging, MTU Optimization |
| **Database Diagnostics** | MySQL/MariaDB, Firestore, SQLite, Lock Contention Analysis, Transactional Integrity |
| **Observability & QA** | Sentry Telemetry, Structured Log Parsing (`tail`, `grep`, regex), CI/CD Debugging |
| **Languages & Scripts** | Python, TypeScript/JavaScript, Bash/Zsh, SQL |

---

## 📂 Portfolio Highlights

### [1. File Hash Upload & Sync Diagnostic Utility](./01-tools/file-hash-sync-debugger/)
A standalone Python CLI utility developed to diagnose and resolve client-to-server data synchronization stalls. Computes multi-threaded chunked hashes, inspects local file locks (`lsof`), measures socket handshake latencies, and cross-references server-side payload metadata.

### [2. PadelPal — Production Integration Core](./02-integrations/padelpal-integration-core/)
Production integration modules extracted and sanitized from the PadelPal venue management platform:
* **OAuth2 Google Calendar Service:** Automated token lifecycle management and two-way calendar sync.
* **Telemetry & Sentry Instrumentation:** Edge and client-side error tracing with contextual breadcrumbs.
* **Atomic Transaction Manager:** ACID-compliant database locking for split-billing and wallet operations.

### [3. Root-Cause Analyses (RCAs) & Technical Post-Mortems](./03-root-cause-analyses/)
* **[RCA-001: Station Payload Sync Socket Drop](./03-root-cause-analyses/RCA-001-station-sync-payload-timeout.md):** Diagnosis of MTU packet fragmentation and hash validation stalls across remote client stations.
* **[RCA-002: High Database Lock Contention](./03-root-cause-analyses/RCA-002-db-lock-contention-batch-migration.md):** Resolution of InnoDB deadlocks and worker pool exhaustion during bulk ledger updates.

### [4. Client Station Troubleshooting Runbook](./04-runbooks/client-station-troubleshooting-runbook.md)
A comprehensive Tier 2/Tier 3 standard operating procedure (SOP) for isolating network, daemon, and database connectivity issues on remote client endpoints.

---

## 📬 Contact & Links
* **LinkedIn:** [linkedin.com/in/ahmed-mahran-mhr](https://www.linkedin.com/in/ahmed-mahran-mhr/)
* **GitHub:** [github.com/AhmedMHR](https://github.com/AhmedMHR)
