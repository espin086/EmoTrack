#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
if [[ -x .venv/bin/python ]]; then
  EMOTRACK_PYTHON=.venv/bin/python
elif [[ -x venv/bin/python ]]; then
  EMOTRACK_PYTHON=venv/bin/python
else
  EMOTRACK_PYTHON=python3
fi
export AWS_DEFAULT_REGION="${AWS_DEFAULT_REGION:-us-east-1}"
export DB_PATH="${DB_PATH:-$PWD/data/emotions.db}"
# A local application should not wait for cloud-instance metadata credentials.
export AWS_EC2_METADATA_DISABLED=true
exec "$EMOTRACK_PYTHON" -m uvicorn backend.app:app --host 127.0.0.1 --port "${EMOTRACK_PORT:-8000}"
