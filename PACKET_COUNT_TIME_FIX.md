# Packet Count & Time Normalization Fix

## Issues Identified

### 1. **Packet Count Discrepancy**
- **Problem**: Backend was maintaining its own `packet_count` counter and overwriting the incoming packet's count
- **Impact**: Different packet counts shown throughout the app, causing confusion
- **Example**: Simulator sends packet #50, backend shows packet #37

### 2. **Mission Time Not Starting from 0**
- **Problem**: Mission time used raw values from incoming packets
- **Impact**: Graphs didn't start from time=0 when connection was established
- **Example**: First packet had missionTime=1234, graphs started at 1234s instead of 0s

### 3. **Timestamp Clarity**
- **Problem**: No clear distinction between mission time (starts from 0) and system timestamp (IST)
- **Impact**: Users couldn't see when packets were actually received

## Solutions Implemented

### Backend Changes (`app.py`)

#### 1. Mission Start Time Tracking
```python
# Added global variable to track when mission starts
mission_start_time = None  # Track when mission starts to normalize time to 0
```

#### 2. Time Normalization in `simulate_packet()` endpoint
```python
# Initialize mission start time on first packet
if mission_start_time is None:
    mission_start_time = processed_data.get('missionTime', 0)
    logger.info(f"🚀 Mission started! Start time: {mission_start_time}s")

# Normalize mission time to start from 0
original_time = processed_data.get('missionTime', 0)
normalized_time = original_time - mission_start_time
processed_data['missionTime'] = normalized_time
```

#### 3. Preserve Original Packet Count
```python
# Use the packet count from the incoming packet (don't override it)
incoming_packet_count = processed_data.get('packetCount', 0)
if incoming_packet_count > 0:
    packet_count = incoming_packet_count
else:
    packet_count += 1
    processed_data['packetCount'] = packet_count
```

#### 4. Reset on Connection
```python
@app.route('/api/connect', methods=['POST'])
def connect_serial():
    global mission_start_time
    
    # Reset mission start time on new connection
    mission_start_time = None
    logger.info("🔄 Mission timer reset - time will start from 0 on first packet")
```

#### 5. Serial Data Collection Update
Same normalization logic applied to `start_data_collection()` function for real serial data.

### Data Processor Changes (`data_processor.py`)

#### 1. IST Timezone Support
```python
from datetime import datetime, timezone, timedelta

# IST timezone (UTC+5:30)
IST = timezone(timedelta(hours=5, minutes=30))
```

#### 2. Enhanced Timestamp Fields
```python
now_ist = datetime.now(IST)
telemetry = {
    # ... other fields ...
    'missionTime': mission_time,  # Will be normalized by app.py
    'timestamp': now_ist.timestamp(),
    'timestampISO': now_ist.isoformat(),
    'timestampIST': now_ist.strftime('%Y-%m-%d %H:%M:%S IST')
}
```

### Frontend Changes (`FlightData_complete.js`)

#### 1. Display Mission Time and IST Timestamp
```javascript
{/* Display current timestamp and mission time */}
{telemetryData && (
  <div style={{ 
    color: '#64b5f6', 
    fontSize: '0.75rem', 
    marginBottom: '12px',
    fontFamily: 'monospace'
  }}>
    🕐 Mission Time: {formatValue(telemetryData.missionTime, 1)}s | 
    📅 IST: {telemetryData.timestampIST || new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}
  </div>
)}
```

## How It Works Now

### 1. **When Connection Starts**
```
[Backend] Connection established
[Backend] 🔄 Mission timer reset - time will start from 0 on first packet
```

### 2. **First Packet Received**
```
[Incoming] TEAM_ID,1234,1,1000.00,...
           (raw mission time = 1234s)

[Backend] 🚀 Mission started! Start time: 1234s
[Backend] Normalizing: 1234 - 1234 = 0s
[Frontend] Mission Time: 0.0s | IST: 2025-10-21 14:30:45 IST
```

### 3. **Subsequent Packets**
```
[Incoming] TEAM_ID,1235,2,990.00,...
           (raw mission time = 1235s)

[Backend] Normalizing: 1235 - 1234 = 1s
[Frontend] Mission Time: 1.0s | IST: 2025-10-21 14:30:46 IST

[Incoming] TEAM_ID,1236,3,980.00,...
           (raw mission time = 1236s)

[Backend] Normalizing: 1236 - 1234 = 2s
[Frontend] Mission Time: 2.0s | IST: 2025-10-21 14:30:47 IST
```

### 4. **Packet Count Consistency**
```
[Simulator] Sends packet count: 1, 2, 3, 4, 5...
[Backend] Preserves packet count: 1, 2, 3, 4, 5...
[Frontend] Displays packet count: 1, 2, 3, 4, 5...
```

## Benefits

### ✅ Consistent Packet Counting
- **Before**: Simulator sends #50, backend shows #37, frontend shows #42
- **After**: All components show #50

### ✅ Time Starts from 0
- **Before**: Graphs start at arbitrary time (e.g., 1234s)
- **After**: Graphs always start at 0s when connection is established

### ✅ Clear Timestamp Display
- **Before**: Only internal timestamps, users couldn't see receive time
- **After**: Shows both mission time (0, 1, 2...) and IST timestamp for logging

### ✅ Real-time Visibility
```
Flight Data & Comprehensive Analysis
Team ID: 2024-ASI-CANSAT-067
✓ Valid Packets: 150 | ✗ Errors: 0 | Total: 150
🕐 Mission Time: 150.0s | 📅 IST: 2025-10-21 14:33:15 IST
```

## Testing Checklist

- [ ] Start backend: `python app.py`
- [ ] Start frontend: `npm start`
- [ ] Run simulator: `python http_simulator.py`
- [ ] Verify mission time starts at 0.0s
- [ ] Verify packet count matches across all components
- [ ] Verify IST timestamp updates in real-time
- [ ] Verify graphs start from time=0
- [ ] Test reconnection (should reset time to 0 again)
- [ ] Verify Excel export shows correct packet counts
- [ ] Verify process log shows correct timestamps

## Key Files Modified

1. **backend/app.py**
   - Added `mission_start_time` global variable
   - Updated `simulate_packet()` to normalize time
   - Updated `connect_serial()` to reset mission timer
   - Updated `start_data_collection()` to normalize serial data

2. **backend/data_processor.py**
   - Added IST timezone support
   - Added `timestampIST` field to telemetry packets
   - Enhanced timestamp handling

3. **frontend/src/components/FlightData_complete.js**
   - Added mission time and IST timestamp display
   - Shows both normalized time and actual receive time

## Notes

- **Mission Time**: Normalized to start from 0 when connection established
- **IST Timestamp**: Actual system time when packet was received (for logging)
- **Packet Count**: Preserved from original packet (no overwriting)
- **Works with both**: HTTP simulator and real serial data
- **Reconnection**: Resets mission time to 0 on new connection

## Verification Commands

```powershell
# Check backend is running
curl http://localhost:5000/api/health

# Watch backend logs
# Look for: "🚀 Mission started! Start time: Xs"
# Look for: "🔄 Mission timer reset"

# Check frontend displays
# Look for: "🕐 Mission Time: 0.0s"
# Look for: "📅 IST: 2025-10-21 HH:MM:SS IST"
```

---

**Status**: ✅ Implemented and ready for testing
**Date**: October 21, 2025
**Team**: 2024-ASI-CANSAT-067
