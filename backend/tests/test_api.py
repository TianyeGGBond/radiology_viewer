import pytest
from fastapi.testclient import TestClient
from main import app

client = TestClient(app)

def test_health_check():
    """Test health check endpoint"""
    response = client.get("/health")
    assert response.status_code == 200
    assert "status" in response.json()

def test_get_jobs():
    """Test getting jobs for a user"""
    response = client.get("/jobs", headers={"X-User-ID": "test_user"})
    assert response.status_code == 200
    assert "jobs" in response.json()

def test_create_job():
    """Test creating a new job"""
    job_data = {
        "tasks": [
            {
                "type": "gaussian_blur",
                "image_ids": ["test_image"]
            }
        ]
    }
    response = client.post("/jobs", json=job_data, headers={"X-User-ID": "test_user"})
    assert response.status_code == 200
    assert "job_id" in response.json()
    assert "status" in response.json()

def test_get_files():
    """Test getting user files"""
    response = client.get("/files", headers={"X-User-ID": "test_user"})
    assert response.status_code == 200
    assert "files" in response.json()
