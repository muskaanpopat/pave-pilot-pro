FROM python:3.11-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    FLASK_ENV=production \
    PORT=10000 \
    ORT_INTRA_THREADS=1 \
    YOLO_CONFIG_DIR=/tmp/infrascan_ultralytics

# Minimal runtime system libraries for OpenCV headless & ONNX Runtime
RUN apt-get update && apt-get install -y --no-install-recommends \
    libglib2.0-0 \
    libgomp1 \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY backend/requirements.txt /app/backend/requirements.txt
RUN pip install --no-cache-dir --upgrade pip && \
    pip install --no-cache-dir -r /app/backend/requirements.txt

COPY backend /app/backend

RUN useradd -m -u 1000 appuser && \
    mkdir -p /app/backend/uploads /app/backend/outputs /app/backend/inference /app/backend/data /tmp/infrascan_ultralytics && \
    chown -R appuser:appuser /app /tmp/infrascan_ultralytics

USER appuser

EXPOSE 10000

CMD ["sh", "-c", "gunicorn --preload -w 1 --threads 2 --max-requests 250 --max-requests-jitter 25 --timeout 120 -b 0.0.0.0:${PORT:-10000} --chdir /app/backend app:app"]
