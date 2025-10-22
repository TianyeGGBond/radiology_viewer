import asyncio
import os
import time
import json
from datetime import datetime
from typing import Dict, Any
import numpy as np
from PIL import Image
import cv2
import pydicom
import nibabel as nib
from database import get_db

async def process_image_task(task_id: str, user_id: str):
    """Process an image task asynchronously"""
    db = await get_db()
    
    # Update task status to running
    await db.tasks.update_one(
        {"id": task_id},
        {
            "$set": {
                "status": "RUNNING",
                "updated_at": datetime.utcnow()
            }
        }
    )
    
    try:
        # Simulate CPU-intensive image processing
        await simulate_image_processing(task_id, db)
        
        # Update task as completed
        await db.tasks.update_one(
            {"id": task_id},
            {
                "$set": {
                    "status": "SUCCEEDED",
                    "progress": 100,
                    "result": {"message": "Processing completed successfully"},
                    "completed_at": datetime.utcnow(),
                    "updated_at": datetime.utcnow()
                }
            }
        )
        
        # Check if all tasks in the job are completed
        await check_job_completion(task_id, db)
        
    except Exception as e:
        # Update task as failed
        await db.tasks.update_one(
            {"id": task_id},
            {
                "$set": {
                    "status": "FAILED",
                    "error": str(e),
                    "completed_at": datetime.utcnow(),
                    "updated_at": datetime.utcnow()
                }
            }
        )
        
        # Update job status
        await db.jobs.update_one(
            {"id": task_id},
            {
                "$set": {
                    "status": "FAILED",
                    "updated_at": datetime.utcnow()
                }
            }
        )

async def simulate_image_processing(task_id: str, db):
    """Process real images with specified tasks"""
    # Get task parameters
    task = await db.tasks.find_one({"id": task_id})
    task_type = task.get("task_type", "process")
    parameters = task.get("parameters", {})
    image_ids = task.get("image_ids", [])
    
    if not image_ids:
        # If no specific images, simulate processing
        await simulate_processing_without_images(task_id, db, task_type, parameters)
    else:
        # Process real images
        await process_real_images(task_id, db, task_type, parameters, image_ids)

async def process_real_images(task_id: str, db, task_type: str, parameters: Dict[str, Any], image_ids: List[str]):
    """Process real images with specified task type"""
    processed_images = []
    total_images = len(image_ids)
    
    for i, image_path in enumerate(image_ids):
        try:
            # Update progress
            progress = int((i / total_images) * 100)
            await db.tasks.update_one(
                {"id": task_id},
                {
                    "$set": {
                        "progress": progress,
                        "updated_at": datetime.utcnow()
                    }
                }
            )
            
            # Process the image based on task type
            if task_type == "gaussian_blur":
                result_path = await process_gaussian_blur(image_path, parameters)
            elif task_type == "resize":
                result_path = await process_resize(image_path, parameters)
            elif task_type == "edge_detection":
                result_path = await process_edge_detection(image_path, parameters)
            elif task_type == "histogram_equalization":
                result_path = await process_histogram_equalization(image_path, parameters)
            elif task_type == "segmentation":
                result_path = await process_segmentation(image_path, parameters)
            else:
                result_path = image_path  # No processing
            
            processed_images.append({
                "original_path": image_path,
                "processed_path": result_path,
                "status": "success"
            })
            
        except Exception as e:
            processed_images.append({
                "original_path": image_path,
                "error": str(e),
                "status": "failed"
            })
    
    # Update final result
    await db.tasks.update_one(
        {"id": task_id},
        {
            "$set": {
                "progress": 100,
                "result": {
                    "processed_images": processed_images,
                    "total_processed": len(processed_images)
                },
                "updated_at": datetime.utcnow()
            }
        }
    )

async def simulate_processing_without_images(task_id: str, db, task_type: str, parameters: Dict[str, Any]):
    """Simulate processing when no specific images are provided"""
    if task_type == "gaussian_blur":
        await simulate_gaussian_blur(task_id, db, parameters)
    elif task_type == "resize":
        await simulate_resize(task_id, db, parameters)
    elif task_type == "mask_generation":
        await simulate_mask_generation(task_id, db, parameters)
    else:
        await simulate_general_processing(task_id, db, parameters)

async def simulate_gaussian_blur(task_id: str, db, parameters: Dict[str, Any]):
    """Simulate Gaussian blur processing"""
    kernel_size = parameters.get("kernel_size", 15)
    
    for progress in range(0, 101, 10):
        await asyncio.sleep(0.5)  # Simulate processing time
        
        await db.tasks.update_one(
            {"id": task_id},
            {
                "$set": {
                    "progress": progress,
                    "updated_at": datetime.utcnow()
                }
            }
        )
        
        if progress < 100:
            # Simulate some CPU work
            dummy_array = np.random.rand(1000, 1000)
            cv2.GaussianBlur(dummy_array, (kernel_size, kernel_size), 0)

# Real image processing functions
async def process_gaussian_blur(image_path: str, parameters: Dict[str, Any]) -> str:
    """Apply Gaussian blur to real image"""
    kernel_size = parameters.get("kernel_size", 5)
    
    # Load image based on file type
    if image_path.lower().endswith('.dcm'):
        # DICOM processing
        ds = pydicom.dcmread(image_path)
        image_array = ds.pixel_array
    elif image_path.lower().endswith(('.nii', '.nii.gz')):
        # NIfTI processing
        nii_img = nib.load(image_path)
        image_array = nii_img.get_fdata()
        # Take middle slice for 2D processing
        if len(image_array.shape) == 3:
            image_array = image_array[:, :, image_array.shape[2] // 2]
    else:
        # Standard image processing
        image = Image.open(image_path)
        image_array = np.array(image)
    
    # Apply Gaussian blur
    blurred = cv2.GaussianBlur(image_array, (kernel_size, kernel_size), 0)
    
    # Save processed image
    output_path = image_path.replace('.', '_blurred.')
    if image_path.lower().endswith('.dcm'):
        # Save as DICOM
        ds.PixelData = blurred.astype(np.uint16).tobytes()
        ds.save_as(output_path)
    else:
        # Save as standard image
        Image.fromarray(blurred.astype(np.uint8)).save(output_path)
    
    return output_path

async def process_resize(image_path: str, parameters: Dict[str, Any]) -> str:
    """Resize real image"""
    width = parameters.get("width", 512)
    height = parameters.get("height", 512)
    
    # Load image
    if image_path.lower().endswith('.dcm'):
        ds = pydicom.dcmread(image_path)
        image_array = ds.pixel_array
    elif image_path.lower().endswith(('.nii', '.nii.gz')):
        nii_img = nib.load(image_path)
        image_array = nii_img.get_fdata()
        if len(image_array.shape) == 3:
            image_array = image_array[:, :, image_array.shape[2] // 2]
    else:
        image = Image.open(image_path)
        image_array = np.array(image)
    
    # Resize image
    resized = cv2.resize(image_array, (width, height))
    
    # Save processed image
    output_path = image_path.replace('.', '_resized.')
    if image_path.lower().endswith('.dcm'):
        ds.PixelData = resized.astype(np.uint16).tobytes()
        ds.save_as(output_path)
    else:
        Image.fromarray(resized.astype(np.uint8)).save(output_path)
    
    return output_path

async def process_edge_detection(image_path: str, parameters: Dict[str, Any]) -> str:
    """Apply edge detection to real image"""
    low_threshold = parameters.get("low_threshold", 50)
    high_threshold = parameters.get("high_threshold", 150)
    
    # Load image
    if image_path.lower().endswith('.dcm'):
        ds = pydicom.dcmread(image_path)
        image_array = ds.pixel_array
    elif image_path.lower().endswith(('.nii', '.nii.gz')):
        nii_img = nib.load(image_path)
        image_array = nii_img.get_fdata()
        if len(image_array.shape) == 3:
            image_array = image_array[:, :, image_array.shape[2] // 2]
    else:
        image = Image.open(image_path)
        image_array = np.array(image)
    
    # Convert to grayscale if needed
    if len(image_array.shape) == 3:
        image_array = cv2.cvtColor(image_array, cv2.COLOR_RGB2GRAY)
    
    # Apply Canny edge detection
    edges = cv2.Canny(image_array.astype(np.uint8), low_threshold, high_threshold)
    
    # Save processed image
    output_path = image_path.replace('.', '_edges.')
    if image_path.lower().endswith('.dcm'):
        ds.PixelData = edges.astype(np.uint16).tobytes()
        ds.save_as(output_path)
    else:
        Image.fromarray(edges).save(output_path)
    
    return output_path

async def process_histogram_equalization(image_path: str, parameters: Dict[str, Any]) -> str:
    """Apply histogram equalization to real image"""
    # Load image
    if image_path.lower().endswith('.dcm'):
        ds = pydicom.dcmread(image_path)
        image_array = ds.pixel_array
    elif image_path.lower().endswith(('.nii', '.nii.gz')):
        nii_img = nib.load(image_path)
        image_array = nii_img.get_fdata()
        if len(image_array.shape) == 3:
            image_array = image_array[:, :, image_array.shape[2] // 2]
    else:
        image = Image.open(image_path)
        image_array = np.array(image)
    
    # Convert to grayscale if needed
    if len(image_array.shape) == 3:
        image_array = cv2.cvtColor(image_array, cv2.COLOR_RGB2GRAY)
    
    # Apply histogram equalization
    equalized = cv2.equalizeHist(image_array.astype(np.uint8))
    
    # Save processed image
    output_path = image_path.replace('.', '_equalized.')
    if image_path.lower().endswith('.dcm'):
        ds.PixelData = equalized.astype(np.uint16).tobytes()
        ds.save_as(output_path)
    else:
        Image.fromarray(equalized).save(output_path)
    
    return output_path

async def process_segmentation(image_path: str, parameters: Dict[str, Any]) -> str:
    """Apply image segmentation to real image"""
    num_clusters = parameters.get("num_clusters", 5)
    
    # Load image
    if image_path.lower().endswith('.dcm'):
        ds = pydicom.dcmread(image_path)
        image_array = ds.pixel_array
    elif image_path.lower().endswith(('.nii', '.nii.gz')):
        nii_img = nib.load(image_path)
        image_array = nii_img.get_fdata()
        if len(image_array.shape) == 3:
            image_array = image_array[:, :, image_array.shape[2] // 2]
    else:
        image = Image.open(image_path)
        image_array = np.array(image)
    
    # Convert to grayscale if needed
    if len(image_array.shape) == 3:
        image_array = cv2.cvtColor(image_array, cv2.COLOR_RGB2GRAY)
    
    # Apply K-means clustering for segmentation
    data = image_array.reshape((-1, 1))
    data = np.float32(data)
    
    criteria = (cv2.TERM_CRITERIA_EPS + cv2.TERM_CRITERIA_MAX_ITER, 20, 1.0)
    _, labels, centers = cv2.kmeans(data, num_clusters, None, criteria, 10, cv2.KMEANS_RANDOM_CENTERS)
    
    # Reshape labels back to image shape
    segmented = labels.reshape(image_array.shape)
    segmented = (segmented * 255 / num_clusters).astype(np.uint8)
    
    # Save processed image
    output_path = image_path.replace('.', '_segmented.')
    if image_path.lower().endswith('.dcm'):
        ds.PixelData = segmented.astype(np.uint16).tobytes()
        ds.save_as(output_path)
    else:
        Image.fromarray(segmented).save(output_path)
    
    return output_path

async def simulate_resize(task_id: str, db, parameters: Dict[str, Any]):
    """Simulate image resize processing"""
    target_size = parameters.get("target_size", (512, 512))
    
    for progress in range(0, 101, 15):
        await asyncio.sleep(0.3)
        
        await db.tasks.update_one(
            {"id": task_id},
            {
                "$set": {
                    "progress": progress,
                    "updated_at": datetime.utcnow()
                }
            }
        )
        
        if progress < 100:
            # Simulate resize work
            dummy_image = Image.new('RGB', (1000, 1000))
            dummy_image.resize(target_size)

async def simulate_mask_generation(task_id: str, db, parameters: Dict[str, Any]):
    """Simulate medical mask generation"""
    mask_type = parameters.get("mask_type", "tumor")
    
    for progress in range(0, 101, 20):
        await asyncio.sleep(0.4)
        
        await db.tasks.update_one(
            {"id": task_id},
            {
                "$set": {
                    "progress": progress,
                    "updated_at": datetime.utcnow()
                }
            }
        )
        
        if progress < 100:
            # Simulate mask generation
            dummy_mask = np.random.rand(256, 256) > 0.8
            cv2.morphologyEx(dummy_mask.astype(np.uint8), cv2.MORPH_CLOSE, np.ones((5,5)))

async def simulate_general_processing(task_id: str, db, parameters: Dict[str, Any]):
    """Simulate general image processing"""
    intensity = parameters.get("intensity", 1.0)
    
    for progress in range(0, 101, 25):
        await asyncio.sleep(0.2)
        
        await db.tasks.update_one(
            {"id": task_id},
            {
                "$set": {
                    "progress": progress,
                    "updated_at": datetime.utcnow()
                }
            }
        )
        
        if progress < 100:
            # Simulate general processing
            dummy_array = np.random.rand(500, 500)
            processed = dummy_array * intensity
            np.clip(processed, 0, 1)

async def check_job_completion(task_id: str, db):
    """Check if all tasks in a job are completed"""
    task = await db.tasks.find_one({"id": task_id})
    job_id = task["job_id"]
    
    # Get all tasks for this job
    all_tasks = await db.tasks.find({"job_id": job_id}).to_list(length=None)
    
    # Check if all tasks are completed
    all_completed = all(task["status"] in ["SUCCEEDED", "FAILED"] for task in all_tasks)
    
    if all_completed:
        # Determine overall job status
        failed_tasks = [t for t in all_tasks if t["status"] == "FAILED"]
        job_status = "FAILED" if failed_tasks else "SUCCEEDED"
        
        await db.jobs.update_one(
            {"id": job_id},
            {
                "$set": {
                    "status": job_status,
                    "completed_at": datetime.utcnow(),
                    "updated_at": datetime.utcnow()
                }
            }
        )
