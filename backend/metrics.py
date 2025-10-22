"""
Prometheus metrics for observability
"""
from prometheus_client import Counter, Histogram, Gauge, start_http_server
import time
import logging

logger = logging.getLogger(__name__)

# Metrics definitions
REQUEST_COUNT = Counter(
    'radiology_requests_total',
    'Total number of requests',
    ['method', 'endpoint', 'status', 'user_id']
)

REQUEST_DURATION = Histogram(
    'radiology_request_duration_seconds',
    'Request duration in seconds',
    ['method', 'endpoint', 'user_id'],
    buckets=[0.1, 0.5, 1.0, 2.5, 5.0, 10.0]
)

QUEUE_DEPTH = Gauge(
    'radiology_queue_depth',
    'Current depth of the job queue'
)

ACTIVE_WORKERS = Gauge(
    'radiology_active_workers',
    'Number of active workers'
)

ACTIVE_TASKS = Gauge(
    'radiology_active_tasks',
    'Number of active tasks',
    ['user_id']
)

TASK_LATENCY = Histogram(
    'radiology_task_latency_seconds',
    'Task processing latency in seconds',
    ['task_type', 'user_id'],
    buckets=[1.0, 5.0, 10.0, 30.0, 60.0, 120.0]
)

JOB_STATUS = Counter(
    'radiology_job_status_total',
    'Total number of jobs by status',
    ['status', 'user_id']
)

UPLOAD_SIZE = Histogram(
    'radiology_upload_size_bytes',
    'Size of uploaded files in bytes',
    ['file_type', 'user_id'],
    buckets=[1024, 10240, 102400, 1048576, 10485760, 104857600]  # 1KB to 100MB
)

class MetricsCollector:
    """Collect and manage metrics"""
    
    def __init__(self):
        self.start_time = time.time()
        self.task_start_times = {}
    
    def record_request(self, method: str, endpoint: str, status: int, user_id: str, duration: float):
        """Record request metrics"""
        REQUEST_COUNT.labels(
            method=method,
            endpoint=endpoint,
            status=status,
            user_id=user_id
        ).inc()
        
        REQUEST_DURATION.labels(
            method=method,
            endpoint=endpoint,
            user_id=user_id
        ).observe(duration)
    
    def update_queue_depth(self, depth: int):
        """Update queue depth metric"""
        QUEUE_DEPTH.set(depth)
    
    def update_active_workers(self, count: int):
        """Update active workers metric"""
        ACTIVE_WORKERS.set(count)
    
    def update_active_tasks(self, user_id: str, count: int):
        """Update active tasks for user"""
        ACTIVE_TASKS.labels(user_id=user_id).set(count)
    
    def start_task_timer(self, task_id: str):
        """Start timing a task"""
        self.task_start_times[task_id] = time.time()
    
    def record_task_completion(self, task_id: str, task_type: str, user_id: str):
        """Record task completion metrics"""
        if task_id in self.task_start_times:
            duration = time.time() - self.task_start_times[task_id]
            TASK_LATENCY.labels(
                task_type=task_type,
                user_id=user_id
            ).observe(duration)
            del self.task_start_times[task_id]
    
    def record_job_status(self, status: str, user_id: str):
        """Record job status change"""
        JOB_STATUS.labels(status=status, user_id=user_id).inc()
    
    def record_upload(self, file_size: int, file_type: str, user_id: str):
        """Record file upload metrics"""
        UPLOAD_SIZE.labels(
            file_type=file_type,
            user_id=user_id
        ).observe(file_size)

# Global metrics collector
metrics_collector = MetricsCollector()

def start_metrics_server(port: int = 8001):
    """Start Prometheus metrics server"""
    try:
        start_http_server(port)
        logger.info(f"Prometheus metrics server started on port {port}")
    except Exception as e:
        logger.error(f"Failed to start metrics server: {e}")
