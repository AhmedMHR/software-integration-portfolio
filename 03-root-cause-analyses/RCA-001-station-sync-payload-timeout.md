# Incident Post-Mortem & RCA: Client Station Sync Hang & Socket Drops

| Metadata | Details |
| :--- | :--- |
| **Incident ID** | INC-2025-0841 |
| **Severity** | High (Critical Data Pipeline Impairment) |
| **Component** | Client Sync Daemon / Ingestion REST API |
| **Author** | Ahmed Mahran (Senior Support & Integration Engineer) |

---

## 1. Problem Statement
Multiple client workstations at high-volume client facilities experienced intermittent freezing during scheduled synchronization routines. Workstation logs reported:
`HTTP 408 Request Timeout` and `SocketTimeoutException: Read timed out after 30000ms`.

---

## 2. Diagnostic Methodology & Investigation Path
1. **Log & Trace Parsing:** Analyzed client debug logs (`tail -500`) and identified that the upload pipeline consistently stalled at the 85% payload boundary on multi-megabyte payloads.
2. **Hash & Lock Analysis:** Used the custom `sync_diagnostics.py` tool. Confirmed the local file was not locked by external processes and MD5 checksum matched the local database hash.
3. **Network & Packet Inspection:** Conducted packet tracing (`tcpdump`) across the VPN gateway. Observed TCP packet retransmissions and dropping when payload packets exceeded standard MTU boundaries.

---

## 3. Root Cause
The client station router had an MTU mismatch (configured at 1500 bytes over a PPPoE/IPSec tunnel with a 1420-byte maximum). Large hashed payload packets were being fragmented, causing silent drops by intermediate firewall inspection rules and triggering client socket timeouts.

---

## 4. Remediation & Long-Term Prevention
1. **Immediate Resolution:** Clamped MTU on the client station network interface to 1400 bytes (`sudo ifconfig en0 mtu 1400`).
2. **Application-Level Fix:** Configured the client sync upload service to utilize chunked streaming (64KB chunks) with exponential backoff retries rather than single monolithic streams.
3. **Tooling:** Deployed the automated `sync_diagnostics.py` check to the Tier 1/2 runbook for rapid pre-escalation triage.
