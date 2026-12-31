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
# The model for the search by meaning (MIT licence), always this same version.
# 755, because Docker gives the new folder the same rights as the files.
ADD --chmod=755 --checksum=sha256:e67e803f624fb4d67dea1c730d06e1067e1b14d830e2c2202569e3ef0f70bb50 \
  https://huggingface.co/minishlab/potion-base-8M/resolve/bf8b056651a2c21b8d2565580b8569da283cab23/tokenizer.json model/
ADD --chmod=755 --checksum=sha256:f65d0f325faadc1e121c319e2faa41170d3fa07d8c89abd48ca5358d9a223de2 \
  https://huggingface.co/minishlab/potion-base-8M/resolve/bf8b056651a2c21b8d2565580b8569da283cab23/model.safetensors model/
COPY app app
USER app
ENV PATH="/srv/.venv/bin:$PATH" PYTHONUNBUFFERED=1
# Render sets PORT. The app writes its own request log, so uvicorn's is off.
CMD ["sh", "-c", "exec uvicorn app.main:create_app --factory --host 0.0.0.0 --port ${PORT:-10000} --no-access-log"]
