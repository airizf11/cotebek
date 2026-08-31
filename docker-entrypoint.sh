#!/bin/sh
set -e

chown -R appuser:appgroup "$ATTACHMENTS_DIR"

exec su-exec appuser:appgroup "$@"