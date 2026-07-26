# Use a lightweight python image
FROM python:3.10-slim

# Set working directory inside container
WORKDIR /app

# Prevent Python from writing .pyc files and enable unbuffered logging
ENV PYTHONDONTWRITEBYTECODE=1
ENV PYTHONUNBUFFERED=1

# Install system dependencies (needed for compilation of certain Python modules)
RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    libpq-dev \
    && rm -rf /var/lib/apt/lists/*

# Copy requirements list and install dependencies
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
RUN pip install --no-cache-dir psycopg2-binary==2.9.9

# Copy backend codebase to working directory
COPY . .

# Expose FastAPI server port
EXPOSE 8000

# Execute server using uvicorn production arguments
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
