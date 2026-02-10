#!/usr/bin/env bash
# wsl-serve.sh — Start a node HTTP server, configure WSL NAT + Windows firewall
#
# Usage: ./wsl-serve.sh <directory> [port]
#   directory: path to serve files from
#   port: TCP port (default: 3085)
#
# Handles:
#   1. Kills any existing process on the port
#   2. Adds Windows portproxy rule (WSL NAT forwarding)
#   3. Adds Windows firewall allow rule
#   4. Starts a node HTTP server with correct MIME types
#   5. Prints the accessible URL

set -euo pipefail

DIR="${1:?Usage: wsl-serve.sh <directory> [port]}"
PORT="${2:-3085}"
DIR="$(cd "$DIR" && pwd)"

PS="/mnt/c/Windows/System32/WindowsPowerShell/v1.0/powershell.exe"

# --- Kill existing process on port ---
EXISTING=$(lsof -ti ":$PORT" 2>/dev/null || true)
if [ -n "$EXISTING" ]; then
  echo "Killing existing process on port $PORT (PID $EXISTING)"
  echo "$EXISTING" | xargs kill 2>/dev/null || true
  sleep 0.5
fi

# --- Get WSL IP ---
WSL_IP=$(ip addr show eth0 | grep -oP 'inet \K[\d.]+')

# --- Configure Windows portproxy + firewall ---
# Try non-elevated first (works if current user has admin token).
# The netsh commands need admin, so we try via Start-Process -Verb RunAs
# but without -Wait to avoid blocking if UAC needs interaction.
echo "Configuring port forwarding (0.0.0.0:$PORT -> $WSL_IP:$PORT)..."

# Write a temporary .ps1 script that Windows can execute elevated
TMPPS="/mnt/c/Users/Public/wsl-portfwd-$PORT.ps1"
cat > "$TMPPS" << PSEOF
netsh interface portproxy delete v4tov4 listenport=$PORT listenaddress=0.0.0.0 2>\$null
netsh interface portproxy add v4tov4 listenport=$PORT listenaddress=0.0.0.0 connectport=$PORT connectaddress=$WSL_IP
\$r = Get-NetFirewallRule -DisplayName "WSL Port $PORT" -ErrorAction SilentlyContinue
if (-not \$r) {
  New-NetFirewallRule -DisplayName "WSL Port $PORT" -Direction Inbound -Action Allow -Protocol TCP -LocalPort $PORT | Out-Null
}
PSEOF

# Run elevated — this pops a UAC dialog on Windows
$PS -Command "Start-Process powershell -Verb RunAs -ArgumentList '-ExecutionPolicy Bypass -File C:\\Users\\Public\\wsl-portfwd-$PORT.ps1'" 2>/dev/null &
PS_PID=$!

# Give UAC a few seconds
sleep 3
kill $PS_PID 2>/dev/null || true

# Verify the rule exists
VERIFY=$($PS -Command "netsh interface portproxy show v4tov4" 2>/dev/null | grep -c "$PORT" || true)
if [ "$VERIFY" -gt 0 ]; then
  echo "OK: portproxy rule active"
else
  echo "WARNING: portproxy rule not confirmed — you may need to accept the UAC prompt"
fi

# --- Start server ---
SERVER_SCRIPT='
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { join, extname, resolve } from "node:path";

const PORT = parseInt(process.env.SERVE_PORT || "3085");
const ROOT = resolve(process.env.SERVE_ROOT || ".");

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js":   "application/javascript; charset=utf-8",
  ".mjs":  "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png":  "image/png",
  ".jpg":  "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif":  "image/gif",
  ".css":  "text/css; charset=utf-8",
  ".svg":  "image/svg+xml",
  ".woff2":"font/woff2",
};

const server = createServer(async (req, res) => {
  let path = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
  if (path === "/") path = "/index.html";
  const filePath = resolve(join(ROOT, path));
  if (!filePath.startsWith(ROOT)) {
    res.writeHead(403); res.end("Forbidden"); return;
  }
  try {
    const data = await readFile(filePath);
    const ext = extname(filePath).toLowerCase();
    res.writeHead(200, {
      "Content-Type": MIME[ext] || "application/octet-stream",
      "Access-Control-Allow-Origin": "*",
      "Cache-Control": "no-cache",
    });
    res.end(data);
  } catch {
    res.writeHead(404); res.end("Not found: " + path);
  }
});

server.listen(PORT, "0.0.0.0", () => {
  console.log("Serving " + ROOT + " on http://0.0.0.0:" + PORT);
});
'

echo "Starting server..."
SERVE_PORT="$PORT" SERVE_ROOT="$DIR" nohup node --input-type=module -e "$SERVER_SCRIPT" > "/tmp/wsl-serve-${PORT}.log" 2>&1 &
SERVER_PID=$!
disown $SERVER_PID
sleep 1

if kill -0 $SERVER_PID 2>/dev/null; then
  echo ""
  echo "=== Server running (PID $SERVER_PID) ==="
  echo "  URL:  http://localhost:$PORT"
  echo "  Log:  /tmp/wsl-serve-${PORT}.log"
  echo "  Stop: kill $SERVER_PID"
else
  echo "ERROR: Server failed to start:"
  cat "/tmp/wsl-serve-${PORT}.log"
  exit 1
fi
