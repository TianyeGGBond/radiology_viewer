from motor.motor_asyncio import AsyncIOMotorClient
from typing import Optional
import os

class Database:
    client: Optional[AsyncIOMotorClient] = None
    database = None

db = Database()

async def get_db():
    return db.database

async def init_db():
    """Initialize database connection"""
    db.client = AsyncIOMotorClient(os.getenv("MONGODB_URL", "mongodb://localhost:27017"))
    db.database = db.client.radiology_viewer
    
    # Create indexes
    await db.database.jobs.create_index("user_id")
    await db.database.jobs.create_index("id")
    await db.database.tasks.create_index("job_id")
    await db.database.tasks.create_index("id")
