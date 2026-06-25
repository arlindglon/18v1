#!/bin/bash
cd /home/z/my-project
echo "[$(date)] starting next dev, PPID=$PPID" >> dev-wrapper.log
trap 'echo "[$(date)] got signal $sig" >> dev-wrapper.log' SIGTERM SIGINT SIGHUP
exec node_modules/.bin/next dev -p 3000
