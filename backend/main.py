from fastapi import FastAPI, HTTPException, Depends, UploadFile, File, Form, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel
from typing import List, Optional, Dict, Any
import uuid
import asyncio
import os
from datetime import datetime
import json
from enum import Enum

# from models import Job, Task, JobStatus, TaskStatus
# from database import get_db, init_db
# from worker import process_image_task
# from auth import get_current_user_id

# Temporary simplified imports
from enum import Enum

# Simple in-memory storage for demo
jobs_storage = {}
tasks_storage = {}

class JobStatus(str, Enum):
    PENDING = "PENDING"
    RUNNING = "RUNNING"
    SUCCEEDED = "SUCCEEDED"
    FAILED = "FAILED"

class TaskStatus(str, Enum):
    PENDING = "PENDING"
    RUNNING = "RUNNING"
    SUCCEEDED = "SUCCEEDED"
    FAILED = "FAILED"

def get_current_user_id(x_user_id: Optional[str] = None) -> str:
    """Extract user ID from X-User-ID header"""
    if not x_user_id:
        return "default_user"
    return x_user_id

app = FastAPI(
    title="Radiology Image Viewer API",
    description="A comprehensive multi-modal medical image viewer with asynchronous processing capabilities",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
    openapi_url="/openapi.json"
)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:3001"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount static files for serving uploaded files
app.mount("/uploads", StaticFiles(directory="uploads"), name="uploads")

# Initialize database (commented out for now)
# @app.on_event("startup")
# async def startup_event():
#     await init_db()

class JobCreateRequest(BaseModel):
    tasks: List[Dict[str, Any]]

class JobResponse(BaseModel):
    job_id: str
    status: str
    created_at: datetime
    tasks: List[Dict[str, Any]]

class TaskResponse(BaseModel):
    task_id: str
    job_id: str
    status: str
    progress: int
    result: Optional[Dict[str, Any]] = None
    error: Optional[str] = None

@app.get("/jobs")
async def get_user_jobs(user_id: str = Depends(get_current_user_id)):
    """Get all jobs for a user"""
    print(f"Getting jobs for user: {user_id}")
    user_jobs = jobs_storage.get(user_id, [])
    return {"jobs": user_jobs}

@app.post("/jobs")
async def create_job(
    job_request: JobCreateRequest,
    user_id: str = Depends(get_current_user_id)
):
    """Create a new job with multiple tasks"""
    job_id = str(uuid.uuid4())
    print(f"Creating job {job_id} for user {user_id}")
    
    # Create tasks
    tasks = []
    for task in job_request.tasks:
        task_id = str(uuid.uuid4())
        task_obj = {
            "task_id": task_id,
            "type": task.get("type", "process"),
            "status": "PENDING",
            "progress": 0,
            "image_ids": task.get("image_ids", [])
        }
        tasks.append(task_obj)
        tasks_storage[task_id] = task_obj
    
    # Create job object
    job_obj = {
        "job_id": job_id,
        "status": "PENDING",
        "created_at": datetime.utcnow().isoformat(),
        "tasks": tasks
    }
    
    # Save job to storage
    if user_id not in jobs_storage:
        jobs_storage[user_id] = []
    jobs_storage[user_id].append(job_obj)
    
    print(f"Saved job {job_id} for user {user_id}, total jobs: {len(jobs_storage[user_id])}")
    
    # Start background processing for each task
    for task in tasks:
        asyncio.create_task(process_task_background(task_id=task["task_id"], user_id=user_id))
    
    return job_obj

@app.get("/jobs/{job_id}")
async def get_job(job_id: str, user_id: str = Depends(get_current_user_id)):
    """Get job status and details"""
    print(f"Getting job {job_id} for user {user_id}")
    user_jobs = jobs_storage.get(user_id, [])
    job = next((j for j in user_jobs if j["job_id"] == job_id), None)
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    return job

@app.get("/tasks/{task_id}")
async def get_task(task_id: str, user_id: str = Depends(get_current_user_id)):
    """Get individual task status"""
    print(f"Getting task {task_id} for user {user_id}")
    task = tasks_storage.get(task_id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task

@app.post("/upload")
async def upload_file(
    file: UploadFile = File(...),
    user_id: str = Depends(get_current_user_id)
):
    """Upload image file for processing"""
    # Create uploads directory for user
    upload_dir = f"uploads/{user_id}"
    os.makedirs(upload_dir, exist_ok=True)
    
    # Save file
    file_path = os.path.join(upload_dir, file.filename)
    with open(file_path, "wb") as buffer:
        content = await file.read()
        buffer.write(content)
    
    return {"message": "File uploaded successfully", "file_path": file_path}

@app.get("/images")
async def get_user_images(user_id: str = Depends(get_current_user_id)):
    """Get list of user's uploaded images"""
    upload_dir = f"uploads/{user_id}"
    if not os.path.exists(upload_dir):
        return []
    
    images = []
    for filename in os.listdir(upload_dir):
        if filename.lower().endswith(('.dcm', '.nii', '.nii.gz', '.png', '.jpg', '.jpeg')):
            images.append(f"{upload_dir}/{filename}")
    
    return images

@app.get("/files")
async def get_user_files(user_id: str = Depends(get_current_user_id)):
    """Get list of user's uploaded files with metadata"""
    print(f"Getting files for user: {user_id}")
    upload_dir = f"uploads/{user_id}"
    print(f"Upload directory: {upload_dir}")
    print(f"Directory exists: {os.path.exists(upload_dir)}")
    
    if not os.path.exists(upload_dir):
        print("Directory does not exist, returning empty files")
        return {"files": []}
    
    files = []
    try:
        files_in_dir = os.listdir(upload_dir)
        print(f"Files in directory: {files_in_dir}")
        
        for filename in files_in_dir:
            if filename.lower().endswith(('.dcm', '.nii', '.nii.gz', '.png', '.jpg', '.jpeg')):
                file_path = os.path.join(upload_dir, filename)
                file_type = "dicom" if filename.lower().endswith('.dcm') else \
                           "nifti" if filename.lower().endswith(('.nii', '.nii.gz')) else \
                           "image"
                
                files.append({
                    "id": f"file_{hash(filename)}",
                    "filename": filename,
                    "file_type": file_type,
                    "url": f"/uploads/{user_id}/{filename}",
                    "dimensions": [512, 512],  # Default dimensions
                    "modality": "CT" if file_type == "dicom" else None,
                    "patient_id": None,
                    "study_id": None,
                    "series_id": None
                })
                print(f"Added file: {filename}")
    except Exception as e:
        print(f"Error listing directory: {e}")
    
    print(f"Returning {len(files)} files")
    return {"files": files}

async def process_task_background(task_id: str, user_id: str):
    """Background task processor that simulates image processing"""
    print(f"Starting background processing for task {task_id}")
    
    # Update task status to RUNNING
    if task_id in tasks_storage:
        tasks_storage[task_id]["status"] = "RUNNING"
        tasks_storage[task_id]["progress"] = 0
    
    # Simulate processing steps
    for progress in range(0, 101, 10):
        await asyncio.sleep(1)  # Simulate processing time
        if task_id in tasks_storage:
            tasks_storage[task_id]["progress"] = progress
            print(f"Task {task_id} progress: {progress}%")
    
    # Mark task as completed
    if task_id in tasks_storage:
        tasks_storage[task_id]["status"] = "SUCCEEDED"
        tasks_storage[task_id]["progress"] = 100
        tasks_storage[task_id]["result"] = {"message": "Processing completed successfully"}
        print(f"Task {task_id} completed successfully")
    
    # Update job status if all tasks are completed
    user_jobs = jobs_storage.get(user_id, [])
    for job in user_jobs:
        if any(task["task_id"] == task_id for task in job["tasks"]):
            # Check if all tasks in this job are completed
            all_completed = all(
                tasks_storage.get(task["task_id"], {}).get("status") == "SUCCEEDED"
                for task in job["tasks"]
            )
            if all_completed:
                job["status"] = "SUCCEEDED"
                print(f"Job {job['job_id']} completed successfully")

@app.get("/health")
async def health_check():
    """Health check endpoint"""
    return {"status": "healthy", "timestamp": datetime.utcnow()}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)