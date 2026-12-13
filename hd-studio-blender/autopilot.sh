#!/bin/bash
# Render navbati tugashini kutadi va avtomatik yakuniy 4K videoni yig'adi.
cd "$(dirname "$0")"
until grep -q ALLDONE logs/queue.log; do sleep 60; done
./assemble.sh > logs/assemble.log 2>&1
