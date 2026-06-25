#!/bin/bash
cd /home/z/my-project/mini-services/xgboost-service
while true; do
  echo "[$(date)] Starting xgboost index.py..."
  python3 index.py
  echo "[$(date)] xgboost exited with code $?, restarting in 3s..."
  sleep 3
done
