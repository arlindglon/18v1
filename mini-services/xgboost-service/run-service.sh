#!/bin/bash
cd /home/z/my-project/mini-services/xgboost-service
while true; do
  echo "[$(date)] starting index.py"
  python3 index.py
  echo "[$(date)] exited code $?, restarting in 3s"
  sleep 3
done
