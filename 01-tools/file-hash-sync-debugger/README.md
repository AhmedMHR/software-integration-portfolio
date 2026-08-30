# File Hash Upload & Sync Diagnostic Utility

## Overview
When client workstations synchronize local binary/XML payloads with centralized SaaS servers, synchronization pipelines can stall due to:
1. Local file locking by third-party background processes.
2. In-flight hash computation mismatches (MD5/SHA-256) between client buffer and server ingestion.
3. Socket timeouts and MTU packet fragmentation during multipart uploads.

This tool was designed for Tier 2/Tier 3 support and integration engineers to run directly on the client machine or via remote shell to instantly isolate sync pipeline failures.

---

## Key Features
* **Multi-Algorithm Hashing:** Calculates MD5 and SHA-256 hashes using streaming 64KB chunks to avoid high RAM consumption on memory-constrained client stations.
* **Process Lock Detection:** Checks whether any background daemon currently holds an active write lock on the target file (`lsof`).
* **Server Verification Ping:** Emulates the client upload handshake, verifies API token validity, and compares the local payload signature against the remote ingestion endpoint.
* **Structured Output:** Produces human-readable terminal reports and JSON summaries for support ticketing systems.

---

## Architecture & Diagnostic Flow

```
+--------------------------+
|  Local Client Station    |
|                          |
|  +--------------------+  |
|  |  Sync Payload File |  |
|  +---------+----------+  |
|            |             |
|  [1. Check File Locks]   | ---> (lsof check against open file handles)
|  [2. Compute Hashes]     | ---> (Streaming 64KB MD5 & SHA-256)
|            |             |
+------------|-------------+
             |
   [3. HTTP Verification]
             |
             v
+--------------------------+
| Central Ingestion Server |
|  - Validates Auth Token  |
|  - Compares Checksum     |
|  - Returns Latency & RTT |
+--------------------------+
```

---

## CLI Usage

### 1. Basic Local File Inspection
```bash
python3 sync_diagnostics.py --file /path/to/sync_payload.dat
```

### 2. End-to-End Endpoint Verification
```bash
python3 sync_diagnostics.py \
  --file /path/to/sync_payload.dat \
  --endpoint https://api.example.com/v1/sync/verify \
  --token "SAMPLE_BEARER_TOKEN"
```

### 3. Machine-Readable JSON Output (for scripts / CI / Ticket logs)
```bash
python3 sync_diagnostics.py --file /path/to/sync_payload.dat --json
```

---

## Sample Diagnostic Report

```text
=======================================================
      CLIENT STATION SYNC DIAGNOSTIC REPORT
=======================================================
Status        : [PASS]
Target File   : /var/data/sync_batch_20260830.dat
Size          : 14.82 MB (15541280 bytes)
SHA-256       : e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855
MD5           : d41d8cd98f00b204e9800998ecf8427e
File Locks    : None
Endpoint HTTP : 200 (Latency: 42.15ms)
=======================================================
```
