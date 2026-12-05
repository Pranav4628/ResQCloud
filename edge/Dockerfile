FROM python:3.11-slim

WORKDIR /app

COPY edge/requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY edge/ ./edge/

EXPOSE 9000

CMD ["uvicorn", "edge.main:app", "--host", "0.0.0.0", "--port", "9000"]
