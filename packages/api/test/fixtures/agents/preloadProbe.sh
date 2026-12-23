#!/bin/sh
[ -z "$LD_PRELOAD" ] || exit 1
cat > /dev/null
echo "Pages: 1"
