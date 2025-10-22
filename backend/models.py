from pydantic import BaseModel
from datetime import datetime
from typing import Optional, Dict, Any, List
from enum import Enum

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

class Job(BaseModel):
    id: str
    user_id: str
    status: JobStatus
    created_at: datetime
    updated_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None

class Task(BaseModel):
    id: str
    job_id: str
    task_type: str
    parameters: Dict[str, Any]
    image_ids: List[str] = []  # Add image ID list
    status: TaskStatus
    progress: int = 0
    result: Optional[Dict[str, Any]] = None
    error: Optional[str] = None
    created_at: datetime
    updated_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None

class ImageMetadata(BaseModel):
    filename: str
    file_type: str  # 'dicom', 'nifti', 'png', 'jpg'
    dimensions: List[int]
    modality: Optional[str] = None
    patient_id: Optional[str] = None
    study_id: Optional[str] = None
    series_id: Optional[str] = None
