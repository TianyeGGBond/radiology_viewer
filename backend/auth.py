from fastapi import HTTPException, Header
from typing import Optional

async def get_current_user_id(x_user_id: Optional[str] = Header(None)) -> str:
    """Extract user ID from X-User-ID header for multi-user isolation"""
    if not x_user_id:
        # For development, use a default user ID
        return "default_user"
    
    # In production, you might want to validate the user ID
    # against a user database or JWT token
    return x_user_id
