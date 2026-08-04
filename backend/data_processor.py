import json
import re
from datetime import datetime, timezone, timedelta
from typing import Dict, Optional, Any, Tuple
import logging

logger = logging.getLogger(__name__)

# IST timezone (UTC+5:30)
IST = timezone(timedelta(hours=5, minutes=30))

class TelemetryProcessor:
    """Processes raw telemetry data from XCTu"""
    
    def __init__(self):
        self.last_processed_time = datetime.now()
        self.last_packet_count = None
        self.corrupted_packets = []
        
    def validate_packet(self, raw_data: str) -> Tuple[bool, Optional[str]]:
        """Validate packet integrity and format
        Returns: (is_valid, error_message)
        """
        # Check if packet is empty
        if not raw_data or raw_data.strip() == '':
            return False, "Empty packet"
        
        # Check for minimum length
        if len(raw_data) < 10:
            return False, "Packet too short"
        
        # Check for CSV format
        if ',' not in raw_data:
            return False, "Invalid format - no comma separators"
        
        # Parse CSV fields
        parts = [part.strip() for part in raw_data.split(',')]
        
        # Minimum 21 fields required for new CanSat format
        if len(parts) < 21:
            return False, f"Insufficient fields - expected 21+, got {len(parts)}"
        
        # Validate packet count sequence (lenient - just warn, don't reject)
        try:
            packet_count = int(parts[2]) if parts[2] else None
            if packet_count is not None and self.last_packet_count is not None:
                if packet_count - self.last_packet_count > 100:
                    logger.warning(f"Large packet gap detected: {packet_count - self.last_packet_count} packets")
        except ValueError:
            logger.warning("Invalid packet count format, continuing anyway")
        
        # Validate numeric fields (lenient - just warn about extreme values)
        try:
            # Altitude check
            if parts[3] and float(parts[3]) > 100000:
                logger.warning(f"Extreme altitude value: {parts[3]}")
            
            # Pressure check  
            if parts[4] and (float(parts[4]) < 100 or float(parts[4]) > 1200):
                logger.warning(f"Unusual pressure value: {parts[4]}")
            
            # Temperature check
            if parts[5] and (float(parts[5]) < -100 or float(parts[5]) > 150):
                logger.warning(f"Unusual temperature value: {parts[5]}")
            
            # Voltage check
            if parts[6] and (float(parts[6]) < 0 or float(parts[6]) > 20):
                logger.warning(f"Unusual voltage value: {parts[6]}")
                
        except (ValueError, IndexError) as e:
            logger.warning(f"Warning parsing numeric values: {str(e)}")
        
        return True, None
        
    def process(self, raw_data: str) -> Optional[Dict[str, Any]]:
        """Process raw data string into structured telemetry with validation"""
        # Clean the data - remove angle brackets if present (XBee API frame format)
        if '<' in raw_data and '>' in raw_data:
            # Remove angle brackets and extract CSV data
            # Pattern: <064><09:54:55><7689>... becomes 064,09:54:55,7689,...
            cleaned = raw_data.replace('<', '').replace('>', ',')
            # Remove trailing comma if present
            cleaned = cleaned.rstrip(',')
            logger.info(f"📦 Cleaned XBee packet: {cleaned[:150]}...")
            raw_data = cleaned
        
        # Validate packet first
        is_valid, error_msg = self.validate_packet(raw_data)
        
        if not is_valid:
            logger.warning(f"❌ CORRUPTED PACKET DROPPED: {error_msg} - Data: {raw_data[:100]}")
            self.corrupted_packets.append({
                'timestamp': datetime.now().isoformat(),
                'raw_data': raw_data,
                'error': error_msg
            })
            return {
                'valid': False,
                'error': error_msg,
                'raw': raw_data,
                'timestamp': datetime.now().isoformat()
            }
        
        try:
            # Try to parse as JSON first
            if raw_data.startswith('{') and raw_data.endswith('}'):
                result = self._process_json_data(raw_data)
            # Try to parse as comma-separated values
            elif ',' in raw_data:
                result = self._process_csv_data(raw_data)
            # Try to parse as key-value pairs
            elif '=' in raw_data or ':' in raw_data:
                result = self._process_key_value_data(raw_data)
            else:
                logger.warning(f"Unknown data format: {raw_data}")
                return None
            
            if result:
                result['valid'] = True
                result['raw'] = raw_data
                result['validationTime'] = datetime.now().isoformat()
                logger.info(f"✅ VALID PACKET {result.get('packetCount', 'N/A')}: Processed successfully")
                
                # Update last packet count
                if 'packetCount' in result and result['packetCount'] is not None:
                    self.last_packet_count = result['packetCount']
            
            return result
                
        except Exception as e:
            logger.error(f"Error processing telemetry data: {e}")
            return None
    
    def _process_json_data(self, data: str) -> Optional[Dict[str, Any]]:
        """Process JSON formatted data"""
        try:
            parsed = json.loads(data)
            return self._standardize_telemetry(parsed)
        except json.JSONDecodeError as e:
            logger.error(f"JSON decode error: {e}")
            return None
    
    def _process_csv_data(self, data: str) -> Optional[Dict[str, Any]]:
        """Process CSV formatted data according to CanSat competition format"""
        # Updated format:
        # TEAM_ID,TIME,PACKET_COUNT,ALTITUDE,PRESSURE,TEMP,VOLTAGE,
        # GNSS_TIME,GNSS_LAT,GNSS_LON,GNSS_ALT,GNSS_SATS,
        # AX,AY,AZ,GX,GY,GZ,ROLL,PITCH,YAW,FLIGHT_STATE
        
        parts = [part.strip() for part in data.split(',')]
        
        logger.info(f"📦 Processing CSV with {len(parts)} fields: {data[:200]}")
        
        # We need at least 22 fields for the complete packet
        if len(parts) >= 21:
            try:
                # Parse required fields - use 0 for missing data
                team_id = parts[0] if parts[0] else 'UNKNOWN'
                
                # Mission time - could be HH:MM:SS format, convert to seconds
                mission_time_str = parts[1] if len(parts) > 1 and parts[1] else '00:00:00'
                try:
                    if ':' in mission_time_str:
                        time_parts = mission_time_str.split(':')
                        mission_time = int(time_parts[0]) * 3600 + int(time_parts[1]) * 60 + float(time_parts[2])
                    else:
                        mission_time = float(mission_time_str) if mission_time_str else 0
                except:
                    mission_time = 0
                
                packet_count = int(parts[2]) if len(parts) > 2 and parts[2] else 0
                altitude = float(parts[3]) if len(parts) > 3 and parts[3] else 0
                pressure = float(parts[4]) if len(parts) > 4 and parts[4] else 0
                temperature = float(parts[5]) if len(parts) > 5 and parts[5] else 0
                voltage = float(parts[6]) if len(parts) > 6 and parts[6] else 0
                
                # Parse GNSS fields (new order: TIME,LAT,LON,ALT,SATS)
                gnss_time = parts[7] if len(parts) > 7 and parts[7] else '00:00:00'
                gnss_lat = float(parts[8]) if len(parts) > 8 and parts[8] else 0
                gnss_lon = float(parts[9]) if len(parts) > 9 and parts[9] else 0
                gnss_alt = float(parts[10]) if len(parts) > 10 and parts[10] else 0
                gnss_sats = int(parts[11]) if len(parts) > 11 and parts[11] and parts[11].replace('-', '').isdigit() else 0
                
                # Parse accelerometer data (AX, AY, AZ)
                accel_x = float(parts[12]) if len(parts) > 12 and parts[12] else 0
                accel_y = float(parts[13]) if len(parts) > 13 and parts[13] else 0
                accel_z = float(parts[14]) if len(parts) > 14 and parts[14] else 0
                
                # Parse gyroscope data (GX, GY, GZ)
                gyro_x = float(parts[15]) if len(parts) > 15 and parts[15] else 0
                gyro_y = float(parts[16]) if len(parts) > 16 and parts[16] else 0
                gyro_z = float(parts[17]) if len(parts) > 17 and parts[17] else 0
                
                # Parse orientation data (ROLL, PITCH, YAW) - now from packet
                roll = float(parts[18]) if len(parts) > 18 and parts[18] else 0
                pitch = float(parts[19]) if len(parts) > 19 and parts[19] else 0
                yaw = float(parts[20]) if len(parts) > 20 and parts[20] else 0
                
                # Calculate gyro spin rate from gyroscope data
                import math
                gyro_spin = math.sqrt(gyro_x**2 + gyro_y**2 + gyro_z**2)
                
                # Parse flight state
                flight_state = parts[21] if len(parts) > 21 and parts[21] else 'UNKNOWN'
                
                # Parse optional data (if any additional fields)
                optional_data = parts[22] if len(parts) > 22 else ''
                
                # Build telemetry packet with all fields (0 for missing numeric data)
                # Note: missionTime will be normalized to start from 0 by app.py
                # timestamp/timestampISO are for logging purposes (IST timezone)
                now_ist = datetime.now(IST)
                telemetry = {
                    'teamId': team_id,
                    'missionTime': mission_time,  # Will be normalized by app.py
                    'packetCount': packet_count,
                    'altitude': altitude,
                    'pressure': pressure,
                    'temperature': temperature,
                    'voltage': voltage,
                    'gps': {
                        'latitude': gnss_lat,
                        'longitude': gnss_lon,
                        'time': gnss_time,
                        'altitude': gnss_alt,
                        'satellites': gnss_sats
                    },
                    'gnss': {  # Alias for compatibility
                        'latitude': gnss_lat,
                        'longitude': gnss_lon,
                        'time': gnss_time,
                        'altitude': gnss_alt,
                        'satellites': gnss_sats
                    },
                    'accelerometer': {
                        'x': accel_x,
                        'y': accel_y,
                        'z': accel_z
                    },
                    'gyroscope': {
                        'x': gyro_x,
                        'y': gyro_y,
                        'z': gyro_z
                    },
                    'orientation': {
                        'roll': roll,
                        'pitch': pitch,
                        'yaw': yaw
                    },
                    'gyroSpinRate': gyro_spin,
                    'flightState': flight_state,
                    'state': flight_state,
                    'missionState': flight_state,
                    'parachuteState': 'NOT_DEPLOYED',  # Not in new format, set default
                    'optionalData': optional_data,
                    'timestamp': now_ist.timestamp(),
                    'timestampISO': now_ist.isoformat(),
                    'timestampIST': now_ist.strftime('%Y-%m-%d %H:%M:%S IST')
                }
                
                # Calculate derived values (use 0 for missing data)
                if altitude is not None and altitude != 0:
                    telemetry['verticalSpeed'] = self._calculate_vertical_speed(altitude)
                else:
                    telemetry['verticalSpeed'] = 0
                    
                # Orientation now comes from packet, no need to calculate
                    
                if gnss_sats is not None and gnss_sats > 0:
                    telemetry['signalStrength'] = min(100, max(0, 80 + (gnss_sats - 4) * 5))
                else:
                    telemetry['signalStrength'] = 0
                    
                if voltage is not None and voltage > 0:
                    telemetry['battery'] = min(100, max(0, (voltage - 3.0) / 1.2 * 100))
                else:
                    telemetry['battery'] = 0
                
                # Also add coordinates field for compatibility (0 if missing)
                telemetry['coordinates'] = {
                    'lat': gnss_lat,
                    'lng': gnss_lon
                }
                
                # Add gas resistance field for VOC chart (default 0)
                telemetry['gasResistance'] = 0  # Will be populated if available in optional data
                
                return telemetry
                
            except (ValueError, IndexError) as e:
                logger.error(f"Error parsing CanSat packet data: {e}")
                logger.error(f"Raw data: {data}")
                return None
        else:
            logger.warning(f"Insufficient data fields in packet: {len(parts)} fields (expected 21+)")
            logger.warning(f"Raw data: {data}")
            return None
    
    def _process_key_value_data(self, data: str) -> Optional[Dict[str, Any]]:
        """Process key-value formatted data"""
        telemetry = {}
        
        # Split by common delimiters
        pairs = re.split(r'[,;|]', data)
        
        for pair in pairs:
            if '=' in pair:
                key, value = pair.split('=', 1)
            elif ':' in pair:
                key, value = pair.split(':', 1)
            else:
                continue
                
            key = key.strip().lower()
            value = value.strip()
            
            try:
                # Try to convert to float
                value = float(value)
            except ValueError:
                # Keep as string if not numeric
                pass
            
            # Map common keys to standard format
            if key in ['lat', 'latitude']:
                telemetry.setdefault('gps', {})['latitude'] = value
            elif key in ['lon', 'lng', 'longitude']:
                telemetry.setdefault('gps', {})['longitude'] = value
            elif key in ['alt', 'altitude']:
                telemetry.setdefault('gps', {})['altitude'] = value
            elif key in ['press', 'pressure']:
                telemetry['pressure'] = value
            elif key in ['temp', 'temperature']:
                telemetry['temperature'] = value
            elif key in ['accel_x', 'ax']:
                telemetry.setdefault('acceleration', {})['x'] = value
            elif key in ['accel_y', 'ay']:
                telemetry.setdefault('acceleration', {})['y'] = value
            elif key in ['accel_z', 'az']:
                telemetry.setdefault('acceleration', {})['z'] = value
            elif key.startswith('gas'):
                sensor_num = key.replace('gas', '') or '1'
                telemetry.setdefault('gas_sensors', {})[f'sensor{sensor_num}'] = value
            else:
                telemetry[key] = value
        
        return self._standardize_telemetry(telemetry) if telemetry else None
    
    def _standardize_telemetry(self, data: Dict[str, Any]) -> Dict[str, Any]:
        """Standardize telemetry data format"""
        now = datetime.now()
        
        standardized = {
            'timestamp': data.get('timestamp', now.timestamp()),
            'datetime': now.isoformat(),
            'gps': {
                'latitude': data.get('gps', {}).get('latitude', 0.0),
                'longitude': data.get('gps', {}).get('longitude', 0.0),
                'altitude': data.get('gps', {}).get('altitude', 0.0)
            },
            'pressure': data.get('pressure', 0.0),
            'temperature': data.get('temperature', 0.0),
            'acceleration': {
                'x': data.get('acceleration', {}).get('x', 0.0),
                'y': data.get('acceleration', {}).get('y', 0.0),
                'z': data.get('acceleration', {}).get('z', 0.0),
                'magnitude': 0.0
            },
            'gas_sensors': {
                'sensor1': data.get('gas_sensors', {}).get('sensor1', 0.0),
                'sensor2': data.get('gas_sensors', {}).get('sensor2', 0.0)
            },
            'system': {
                'battery_level': data.get('battery', 100.0),
                'signal_strength': data.get('signal', 100.0),
                'status': data.get('status', 'OK')
            }
        }
        
        # Calculate acceleration magnitude
        acc = standardized['acceleration']
        acc['magnitude'] = (acc['x']**2 + acc['y']**2 + acc['z']**2)**0.5
        
        return standardized
    
    def _calculate_vertical_speed(self, current_altitude: float) -> float:
        """Calculate vertical speed based on altitude change"""
        # Return None if altitude is None
        if current_altitude is None:
            return None
            
        if not hasattr(self, '_last_altitude') or not hasattr(self, '_last_time'):
            self._last_altitude = current_altitude
            self._last_time = datetime.now()
            return 0.0
        
        current_time = datetime.now()
        time_diff = (current_time - self._last_time).total_seconds()
        
        if time_diff > 0:
            altitude_diff = current_altitude - self._last_altitude
            vertical_speed = altitude_diff / time_diff
            
            self._last_altitude = current_altitude
            self._last_time = current_time
            
            return vertical_speed
        
        return 0.0
    
    def _calculate_orientation(self, accelerometer: Dict[str, float]) -> Dict[str, float]:
        """Calculate orientation (pitch, roll, yaw) from accelerometer data"""
        import math
        
        try:
            x = accelerometer.get('x')
            y = accelerometer.get('y')
            z = accelerometer.get('z')
            
            # Return None values if any accelerometer axis is None
            if x is None or y is None or z is None:
                return {'pitch': None, 'roll': None, 'yaw': None}
            
            # Calculate pitch and roll from accelerometer
            pitch = math.atan2(-x, math.sqrt(y*y + z*z)) * 180.0 / math.pi
            roll = math.atan2(y, z) * 180.0 / math.pi
            
            # Yaw cannot be determined from accelerometer alone, would need magnetometer
            yaw = None  # Set to None since we can't calculate it
            
            return {
                'pitch': pitch,
                'roll': roll,
                'yaw': yaw
            }
        except (KeyError, ZeroDivisionError, TypeError):
            return {'pitch': None, 'roll': None, 'yaw': None}
