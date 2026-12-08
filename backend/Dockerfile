# ==============================================================================
# Multi-Stage Enterprise Production Dockerfile for UrbanGen AI Backend
# ==============================================================================

# Stage 1: Build & Dependency Resolution
FROM python:3.11-slim AS builder

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1

WORKDIR /build

RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    curl \
    && rm -rf /var/lib/apt/lists/*

COPY backend/requirements.txt .
RUN pip install --upgrade pip && \
    pip install --user --index-url https://download.pytorch.org/whl/cpu torch torchvision && \
    pip install --user -r requirements.txt

# Stage 2: Hardened Non-Root Production Runtime
FROM python:3.11-slim AS runner

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PORT=8000 \
    WEB_CONCURRENCY=1 \
    URBANGEN_LOW_MEMORY=1 \
    OMP_NUM_THREADS=1 \
    MKL_NUM_THREADS=1 \
    MALLOC_ARENA_MAX=2 \
    MALLOC_MMAP_THRESHOLD_=65536 \
    PATH="/home/appuser/.local/bin:${PATH}"

# Install curl for cloud healthcheck probes
RUN apt-get update && apt-get install -y --no-install-recommends \
    curl \
    && rm -rf /var/lib/apt/lists/*

# Create unprivileged system group & user (UID 10001)
RUN groupadd -g 10001 appgroup && \
    useradd -u 10001 -g appgroup -m -s /bin/bash appuser

WORKDIR /app

# Copy installed Python packages from builder
COPY --from=builder /root/.local /home/appuser/.local

# Copy application code and only required verified artifacts
COPY backend /app/backend
COPY outputs/aid_results /app/outputs/aid_results
COPY outputs/gpt /app/outputs/gpt
COPY outputs/paper_results /app/outputs/paper_results
COPY outputs/splits /app/outputs/splits
COPY docs /app/docs
COPY pune_datasets/pune_ward_spatial_cache.json /app/pune_datasets/pune_ward_spatial_cache.json

# Fail the image build if Git LFS artifacts were not hydrated. Starting a
# container with pointer files produces a misleadingly healthy HTTP process
# but no usable inference models.
RUN python - <<'PY'
from pathlib import Path

required = [
    Path('/app/outputs/aid_results/ae_best_seed42.pth'),
    Path('/app/outputs/aid_results/vae_best_seed42.pth'),
    Path('/app/outputs/aid_results/probe_resnet18.pth'),
    Path('/app/outputs/aid_results/gan_best_ema_seed42.pth'),
    Path('/app/outputs/aid_results/ddpm_best_seed42.pth'),
    Path('/app/outputs/gpt/model.pth'),
]
missing = [str(p) for p in required if not p.is_file()]
pointers = [str(p) for p in required if p.is_file() and p.read_bytes()[:64].startswith(b'version https://git-lfs.github.com/spec/v1')]
if missing or pointers:
    raise SystemExit(f'Model artifacts are incomplete. missing={missing}; git_lfs_pointers={pointers}')
PY

# Set ownership to unprivileged user
RUN chown -R appuser:appgroup /app /home/appuser

USER appuser

WORKDIR /app/backend
EXPOSE 8000

# Cloud-native health check
HEALTHCHECK --interval=15s --timeout=5s --start-period=20s --retries=3 \
    CMD curl -f http://127.0.0.1:${PORT:-8000}/healthz || exit 1

# Launch production server with 1 worker to fit Render Free Tier (512MB RAM)
CMD ["sh", "-c", "uvicorn api:app --host 0.0.0.0 --port ${PORT:-8000} --workers 1 --proxy-headers --forwarded-allow-ips '*'"]
