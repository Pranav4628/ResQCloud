"""WSGI entry point for Elastic Beanstalk with Gunicorn"""
import os
from app.main import app

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
