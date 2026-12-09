"""
Timezone utilities for India Standard Time (IST).

All datetimes in ResQCloud should be stored and worked with in IST (UTC+5:30),
not UTC. This ensures consistency across the system regardless of server location.
"""
from datetime import datetime, timezone, timedelta
import pytz

# India Standard Time is UTC+5:30, never observes DST
IST = pytz.timezone('Asia/Kolkata')


def get_ist_now():
    """
    Return the current time in India Standard Time (IST).
    
    This should be used instead of datetime.utcnow() or datetime.now() everywhere
    in the backend to ensure all timestamps are stored in IST.
    
    Returns:
        datetime: Current time with IST timezone info (timezone-aware)
    """
    return datetime.now(IST)


def utc_to_ist(utc_dt):
    """
    Convert a UTC datetime to IST.
    
    If the input datetime is naive (no timezone info), it's assumed to be UTC.
    
    Args:
        utc_dt (datetime): A UTC datetime, naive or timezone-aware
        
    Returns:
        datetime: The same moment in IST with timezone info
    """
    if utc_dt is None:
        return None
    
    # If naive, assume it's UTC
    if utc_dt.tzinfo is None:
        utc_dt = utc_dt.replace(tzinfo=timezone.utc)
    
    return utc_dt.astimezone(IST)


def to_iso_with_offset(dt):
    """
    Convert a datetime to ISO 8601 string with IST offset.
    
    Example: 2024-09-20T15:30:45+05:30
    
    Args:
        dt (datetime): Any datetime, naive or timezone-aware
        
    Returns:
        str: ISO 8601 format string with +05:30 offset
    """
    if dt is None:
        return None
    
    # If naive, assume UTC
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=timezone.utc)
    
    # Convert to IST
    ist_dt = dt.astimezone(IST)
    
    # Return ISO format with offset
    return ist_dt.isoformat()
