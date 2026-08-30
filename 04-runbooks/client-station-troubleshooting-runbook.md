# Client Station Diagnostic & Recovery Runbook

**Audience:** Tier 2 / Tier 3 Application & Support Engineers  
**Target Operating Systems:** macOS & Linux Client Workstations

---

## Stage 1: Process & Service Health Diagnostics

### 1. Identify Running Background Daemons
```bash
# Check if sync daemons or database processes are active
ps aux | grep -E "(sync_daemon|mysqld|mpx)" | grep -v grep
```

### 2. Verify Open Ports & Sockets
```bash
# Verify local service listeners (e.g., standard ports 8080, 3306, 5000)
lsof -iTCP -sTCP:LISTEN -n -P
```

### 3. Detect Stuck File Locks
```bash
# Check for stale lockfiles holding database handles
ls -la /tmp/*.lock
find /var/run -name "*.pid"
```

---

## Stage 2: Database Connectivity & Lock Diagnostics

### 1. Verify Host-to-Database Socket Connectivity
```bash
# Check network socket reachability without full client login
nc -zv -w 3 db-server.internal 3306
```

### 2. Inspect Active Threads and Lock Trees (MySQL/MariaDB)
```bash
# Run processlist check for long-running transactions
mysql -u support_diag -p -e "SHOW FULL PROCESSLIST;" | grep -i "Locked"

# Inspect latest InnoDB deadlocks
mysql -u support_diag -p -e "SHOW ENGINE INNODB STATUS\G" | grep -A 20 "LATEST DETECTED DEADLOCK"
```

---

## Stage 3: Network & Gateway Verification

### 1. Traceroute & Routing Inspection
```bash
# Trace route to cloud ingestion endpoint
traceroute -q 1 api.example.com
```

### 2. MTU Packet Boundary Check (Non-Fragmenting Ping)
```bash
# macOS MTU verification (1472 bytes payload + 28 bytes header = 1500 byte packet)
ping -D -s 1472 api.example.com

# If fragmentation occurs, step down to find the MTU boundary
ping -D -s 1372 api.example.com
```
