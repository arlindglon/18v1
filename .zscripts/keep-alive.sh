#!/bin/bash
# Checks if Next.js is running on port 3000, restarts if not
if ! curl -s --max-time 3 http://localhost:3000/ > /dev/null 2>&1; then
  echo "[$(date)] Next.js down, restarting..." >> /home/z/my-project/.zscripts/keep-alive.log
  cd /home/z/my-project
  pkill -f "next dev" 2>/dev/null; pkill -f "next-server" 2>/dev/null; sleep 1
  nohup bun run dev > /home/z/my-project/dev.log 2>&1 &
  disown
  echo "[$(date)] Restarted, PID=$!" >> /home/z/my-project/.zscripts/keep-alive.log
fi
# Also check xgboost
if ! curl -s --max-time 3 http://localhost:3030/api/status > /dev/null 2>&1; then
  echo "[$(date)] xgboost down, restarting..." >> /home/z/my-project/.zscripts/keep-alive.log
  cd /home/z/my-project/mini-services/xgboost-service
  nohup python3 index.py > /home/z/my-project/mini-services/xgboost-service/service.log 2>&1 &
  disown
  echo "[$(date)] xgboost restarted, PID=$!" >> /home/z/my-project/.zscripts/keep-alive.log
fi
