# Incident Post-Mortem & RCA: Database Lock Contention & Transaction Timeouts

| Metadata | Details |
| :--- | :--- |
| **Incident ID** | INC-2025-1102 |
| **Severity** | Critical (Workstation Freezes during Billing Cycle) |
| **Component** | Relational Database Engine (MySQL/MariaDB) |
| **Author** | Ahmed Mahran (Senior Support & Integration Engineer) |

---

## 1. Problem Statement
During monthly fee schedule batch updates and bulk ledger reconciliation, client workstations hung indefinitely, resulting in `Error 1205: Lock wait timeout exceeded; try restarting transaction` and application-level 500 errors.

---

## 2. Diagnostic Methodology & Investigation Path
1. **Process Analysis:** Executed `SHOW FULL PROCESSLIST;` during peak load. Observed over 45 concurrent connections stuck in `Searching rows for update` and `Waiting for table metadata lock`.
2. **Engine Diagnostics:** Extracted `SHOW ENGINE INNODB STATUS;` to inspect the latest detected deadlock and active lock trees.
3. **Query Profiling:** Discovered a legacy batch migration script was executing an unindexed `UPDATE` spanning over 150,000 billing ledger records inside a single open transaction block, acquiring exclusive table-level locks.

---

## 3. Root Cause
The bulk ledger update script lacked composite indexing on `(client_id, billing_cycle_id, status)` and held open transactions for up to 4 minutes. Concurrent workstation POS terminals attempting to record real-time patient transactions were starved of locks, hitting the 50-second InnoDB lock timeout threshold.

---

## 4. Remediation & Long-Term Prevention
1. **Immediate Resolution:** Terminated the blocking batch PID and established dedicated off-peak execution windows.
2. **Schema & Index Optimization:** Added composite B-Tree indexes on `billing_ledger (client_id, status, transaction_date)`.
3. **Refactored Batch Logic:** Re-engineered the batch update routine to process records in deterministic chunks of 500 rows with explicit commits between batches (`COMMIT;`), reducing lock holding time from 240 seconds to under 120 milliseconds per chunk.
