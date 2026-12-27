#!/bin/sh
# Refresh the news file every day at noon. GNEWS_API_KEY must be set in the crontab.
ROOT=$(cd "$(dirname "$0")/.." && pwd)
CRON_LINE="0 12 * * * cd '$ROOT' && python3 scripts/generate_news.py"
if crontab -l 2>/dev/null | grep -qF "$CRON_LINE"; then
  echo "Already installed"
else
  (crontab -l 2>/dev/null; echo "$CRON_LINE") | crontab -
  echo "Installed: $CRON_LINE"
fi
