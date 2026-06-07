FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1
ENV PYTHONUNBUFFERED=1
ENV GRPC_PORT=50052

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .
RUN python -m grpc_tools.protoc \
    -I proto \
    --python_out=app/generated \
    --grpc_python_out=app/generated \
    proto/catalog_rating.proto

EXPOSE 50052

CMD ["python", "-m", "app.main"]
