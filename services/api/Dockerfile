FROM python:3.12-slim AS builder
COPY --from=ghcr.io/astral-sh/uv:0.14.0 /uv /bin/
ENV UV_NO_DEV=1 UV_LINK_MODE=copy UV_COMPILE_BYTECODE=1 UV_PYTHON_DOWNLOADS=0
WORKDIR /srv
COPY pyproject.toml uv.lock ./
RUN uv sync --locked

FROM python:3.12-slim
RUN useradd --system --no-create-home app
WORKDIR /srv
COPY --from=builder /srv/.venv .venv
COPY app app
USER app
ENV PATH="/srv/.venv/bin:$PATH" PYTHONUNBUFFERED=1
# Render sets PORT. The app writes its own request log, so uvicorn's is off.
CMD ["sh", "-c", "exec uvicorn app.main:create_app --factory --host 0.0.0.0 --port ${PORT:-10000} --no-access-log"]
