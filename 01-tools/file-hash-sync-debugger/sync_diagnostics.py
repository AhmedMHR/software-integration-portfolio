#!/usr/bin/env python3
"""
File Hash Upload & Sync Diagnostic Utility
Author: Ahmed Mahran
Purpose: Diagnose file upload hangs, hash mismatches, and socket timeouts on client stations.
"""

import argparse
import hashlib
import json
import os
import subprocess
import sys
import time
import urllib.error
import urllib.request


class SyncDiagnostics:
    def __init__(self, file_path: str, endpoint: str = None, token: str = None):
        self.file_path = os.path.abspath(file_path)
        self.endpoint = endpoint
        self.token = token
        self.results = {
            "timestamp": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
            "file_info": {},
            "hashes": {},
            "file_locks": [],
            "network_verification": {},
            "status": "PASS",
            "diagnostics": []
        }

    def check_file_properties(self) -> bool:
        """Inspects file existence, readability, and size."""
        if not os.path.exists(self.file_path):
            self.results["status"] = "FAIL"
            self.results["diagnostics"].append(f"File not found: {self.file_path}")
            return False

        if not os.access(self.file_path, os.R_OK):
            self.results["status"] = "FAIL"
            self.results["diagnostics"].append("Permission denied: Cannot read file.")
            return False

        stat = os.stat(self.file_path)
        self.results["file_info"] = {
            "path": self.file_path,
            "size_bytes": stat.st_size,
            "size_mb": round(stat.st_size / (1024 * 1024), 2),
            "last_modified": time.strftime("%Y-%m-%d %H:%M:%S", time.localtime(stat.st_mtime))
        }

        if stat.st_size == 0:
            self.results["status"] = "WARN"
            self.results["diagnostics"].append("File size is 0 bytes (empty payload).")

        return True

    def calculate_streaming_hashes(self, chunk_size: int = 65536):
        """Computes MD5 and SHA-256 hashes using memory-safe streaming."""
        md5 = hashlib.md5()
        sha256 = hashlib.sha256()

        start_time = time.time()
        with open(self.file_path, "rb") as f:
            while chunk := f.read(chunk_size):
                md5.update(chunk)
                sha256.update(chunk)

        elapsed = time.time() - start_time
        self.results["hashes"] = {
            "md5": md5.hexdigest(),
            "sha256": sha256.hexdigest(),
            "hashing_time_sec": round(elapsed, 4)
        }

    def check_file_locks(self):
        """Checks if another application or daemon has locked the file (macOS / Linux)."""
        try:
            cmd = ["lsof", "-t", self.file_path]
            output = subprocess.check_output(cmd, stderr=subprocess.DEVNULL).decode().strip()
            pids = output.split("
") if output else []
            current_pid = str(os.getpid())
            active_locks = [pid for pid in pids if pid and pid != current_pid]

            self.results["file_locks"] = active_locks
            if active_locks:
                self.results["status"] = "WARN"
                self.results["diagnostics"].append(f"File is locked by PID(s): {', '.join(active_locks)}")
        except Exception:
            self.results["file_locks"] = "Unavailable (lsof error or unsupported OS)"

    def verify_server_endpoint(self):
        """Tests server connectivity, authentication, and hash matching."""
        if not self.endpoint:
            self.results["network_verification"]["status"] = "SKIPPED (No endpoint supplied)"
            return

        headers = {
            "User-Agent": "Station-Sync-Diagnostics/1.0",
            "Content-Type": "application/json"
        }
        if self.token:
            headers["Authorization"] = f"Bearer {self.token}"

        payload = json.dumps({
            "filename": os.path.basename(self.file_path),
            "size_bytes": self.results["file_info"].get("size_bytes", 0),
            "md5": self.results["hashes"].get("md5"),
            "sha256": self.results["hashes"].get("sha256")
        }).encode("utf-8")

        start_time = time.time()
        req = urllib.request.Request(self.endpoint, data=payload, headers=headers, method="POST")

        try:
            with urllib.request.urlopen(req, timeout=10) as response:
                latency = round((time.time() - start_time) * 1000, 2)
                resp_data = response.read().decode("utf-8")
                self.results["network_verification"] = {
                    "http_status": response.status,
                    "latency_ms": latency,
                    "response": resp_data
                }
        except urllib.error.HTTPError as e:
            self.results["status"] = "FAIL"
            self.results["network_verification"] = {
                "http_status": e.code,
                "error": e.reason,
                "response": e.read().decode("utf-8", errors="ignore")
            }
            self.results["diagnostics"].append(f"Server returned HTTP error {e.code}: {e.reason}")
        except urllib.error.URLError as e:
            self.results["status"] = "FAIL"
            self.results["network_verification"] = {
                "error": str(e.reason)
            }
            self.results["diagnostics"].append(f"Network connection failed: {e.reason}")

    def run(self) -> dict:
        """Executes full diagnostic suite."""
        if self.check_file_properties():
            self.calculate_streaming_hashes()
            self.check_file_locks()
            self.verify_server_endpoint()
        return self.results


def main():
    parser = argparse.ArgumentParser(description="Client Station File Upload & Sync Diagnostics")
    parser.add_argument("--file", required=True, help="Path to the file to inspect")
    parser.add_argument("--endpoint", required=False, help="Verification API endpoint URL")
    parser.add_argument("--token", required=False, help="Bearer token for API auth")
    parser.add_argument("--json", action="store_true", help="Output only raw JSON")

    args = parser.parse_args()

    debugger = SyncDiagnostics(file_path=args.file, endpoint=args.endpoint, token=args.token)
    results = debugger.run()

    if args.json:
        print(json.dumps(results, indent=2))
        return

    print("
" + "=" * 55)
    print("      CLIENT STATION SYNC DIAGNOSTIC REPORT")
    print("=" * 55)
    print(f"Status        : [{results['status']}]")
    print(f"Target File   : {results.get('file_info', {}).get('path', args.file)}")
    print(f"Size          : {results.get('file_info', {}).get('size_mb', 0)} MB ({results.get('file_info', {}).get('size_bytes', 0)} bytes)")
    print(f"SHA-256       : {results.get('hashes', {}).get('sha256', 'N/A')}")
    print(f"MD5           : {results.get('hashes', {}).get('md5', 'N/A')}")
    print(f"File Locks    : {results.get('file_locks', 'None')}")

    if results.get("network_verification"):
        net = results["network_verification"]
        print(f"Endpoint HTTP : {net.get('http_status', 'N/A')} (Latency: {net.get('latency_ms', 'N/A')}ms)")

    if results["diagnostics"]:
        print("
Diagnostic Warnings / Errors:")
        for diag in results["diagnostics"]:
            print(f"  * {diag}")
    print("=" * 55 + "
")


if __name__ == "__main__":
    main()
