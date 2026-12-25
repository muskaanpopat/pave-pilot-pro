FROM python:3.11-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    FLASK_ENV=production \
    PORT=7860 \
    YOLO_CONFIG_DIR=/tmp/infrascan_ultralytics

# Minimal runtime system libraries for OpenCV headless & Pillow
RUN apt-get update && apt-get install -y --no-install-recommends \
    libglib2.0-0 \
    libgomp1 \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Install CPU-only PyTorch first to keep image compact and fast
RUN pip install --no-cache-dir --upgrade pip && \
    pip install --no-cache-dir --extra-index-url https://download.pytorch.org/whl/cpu \
        torch==2.5.1+cpu \
        torchvision==0.20.1+cpu

COPY backend/requirements.txt /app/backend/requirements.txt

# Install remaining backend dependencies (excluding cuda torch wheels)
RUN grep -vE '^(torch|torchvision)\b' /app/backend/requirements.txt > /tmp/req_nocuda.txt && \
    pip install --no-cache-dir -r /tmp/req_nocuda.txt && \
    rm -f /tmp/req_nocuda.txt

COPY backend /app/backend

# Create non-root user for container security (required by Hugging Face Spaces)
RUN useradd -m -u 1000 appuser && \
    mkdir -p /app/backend/uploads /app/backend/outputs /app/backend/inference /app/backend/data /tmp/infrascan_ultralytics && \
    chown -R appuser:appuser /app /tmp/infrascan_ultralytics

USER appuser

EXPOSE 7860

CMD ["sh", "-c", "gunicorn -w 1 --threads 4 -b 0.0.0.0:${PORT:-7860} --timeout 120 --chdir /app/backend app:app"]
