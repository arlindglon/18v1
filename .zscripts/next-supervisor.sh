#!/bin/bash
cd /home/z/my-project
while true; do
  echo "[$(date)] starting next dev" >> dev.log
  node_modules/.bin/next dev -p 3000 >> dev.log 2>&1
  echo "[$(date)] next exited code $?, restarting in 5s" >> dev.log
  sleep 5
done
