import numpy as np
import math
from typing import Dict, List, Tuple, Any
from datetime import datetime, timedelta
import logging

logger = logging.getLogger(__name__)

class TrajectoryPredictor:
    """Predicts trajectory and landing point using physics calculations"""
    
    def __init__(self):
        self.g = 9.81  # Gravity (m/s²)
        self.air_density = 1.225  # Air density at sea level (kg/m³)
        self.drag_coefficient = 0.47  # Sphere drag coefficient
        self.mass = 1.0  # Default mass in kg
        self.radius = 0.05  # Default radius in meters
        
    def predict_landing(self, telemetry: Dict[str, Any]) -> Dict[str, Any]:
        """Predict landing point based on current telemetry"""
        try:
            # Extract current state
            current_pos = self._extract_position(telemetry)
            current_vel = self._estimate_velocity(telemetry)
            current_acc = self._extract_acceleration(telemetry)
            
            # Predict trajectory
            trajectory_points = self._calculate_trajectory(
                current_pos, current_vel, current_acc
            )
            
            # Find landing point
            landing_point = self._find_landing_point(trajectory_points)
            
            # Calculate flight time
            flight_time = self._calculate_flight_time(current_pos, current_vel)
            
            return {
                'landing_point': landing_point,
                'trajectory': trajectory_points,
                'flight_time': flight_time,
                'current_position': current_pos,
                'current_velocity': current_vel,
                'timestamp': datetime.now().isoformat()
            }
            
        except Exception as e:
            logger.error(f"Trajectory prediction error: {e}")
            raise
    
    def _extract_position(self, telemetry: Dict[str, Any]) -> Tuple[float, float, float]:
        """Extract position from telemetry (lat, lon, alt)"""
        gps = telemetry.get('gps', {})
        lat = gps.get('latitude', 0.0)
        lon = gps.get('longitude', 0.0)
        alt = gps.get('altitude', 0.0)
        
        # Convert to cartesian coordinates (simplified)
        x = lon * 111320 * math.cos(math.radians(lat))  # meters
        y = lat * 110540  # meters
        z = alt  # meters
        
        return (x, y, z)
    
    def _estimate_velocity(self, telemetry: Dict[str, Any]) -> Tuple[float, float, float]:
        """Estimate velocity from acceleration (simplified)"""
        # This is a simplified approach - in reality, you'd use historical data
        # to calculate velocity from position changes over time
        
        acc = telemetry.get('acceleration', {})
        dt = 0.1  # Assume 0.1s time step
        
        # Estimate velocity components (very simplified)
        vx = acc.get('x', 0.0) * dt
        vy = acc.get('y', 0.0) * dt
        vz = acc.get('z', 0.0) * dt - self.g * dt  # Account for gravity
        
        return (vx, vy, vz)
    
    def _extract_acceleration(self, telemetry: Dict[str, Any]) -> Tuple[float, float, float]:
        """Extract acceleration from telemetry"""
        acc = telemetry.get('acceleration', {})
        ax = acc.get('x', 0.0)
        ay = acc.get('y', 0.0)
        az = acc.get('z', 0.0)
        
        return (ax, ay, az)
    
    def _calculate_trajectory(self, pos: Tuple[float, float, float], 
                            vel: Tuple[float, float, float],
                            acc: Tuple[float, float, float]) -> List[Dict[str, float]]:
        """Calculate trajectory points using physics simulation"""
        x0, y0, z0 = pos
        vx0, vy0, vz0 = vel
        ax0, ay0, az0 = acc
        
        trajectory = []
        dt = 0.1  # Time step in seconds
        t = 0.0
        
        x, y, z = x0, y0, z0
        vx, vy, vz = vx0, vy0, vz0
        
        # Simulate until ground impact (z <= 0) or max time
        max_time = 300  # 5 minutes max
        
        while z > 0 and t < max_time:
            # Calculate drag force
            v_magnitude = math.sqrt(vx**2 + vy**2 + vz**2)
            if v_magnitude > 0:
                drag_force = 0.5 * self.air_density * self.drag_coefficient * \
                           math.pi * self.radius**2 * v_magnitude**2
                
                # Drag acceleration (opposite to velocity direction)
                drag_ax = -drag_force * vx / (self.mass * v_magnitude)
                drag_ay = -drag_force * vy / (self.mass * v_magnitude)
                drag_az = -drag_force * vz / (self.mass * v_magnitude)
            else:
                drag_ax = drag_ay = drag_az = 0
            
            # Total acceleration
            ax = ax0 + drag_ax
            ay = ay0 + drag_ay
            az = az0 + drag_az - self.g  # Include gravity
            
            # Update velocity
            vx += ax * dt
            vy += ay * dt
            vz += az * dt
            
            # Update position
            x += vx * dt
            y += vy * dt
            z += vz * dt
            
            # Convert back to lat/lon for display
            lat = y / 110540
            lon = x / (111320 * math.cos(math.radians(lat))) if lat != 0 else 0
            
            trajectory.append({
                'time': t,
                'latitude': lat,
                'longitude': lon,
                'altitude': max(0, z),
                'velocity_x': vx,
                'velocity_y': vy,
                'velocity_z': vz,
                'speed': v_magnitude
            })
            
            t += dt
        
        return trajectory
    
    def _find_landing_point(self, trajectory: List[Dict[str, float]]) -> Dict[str, float]:
        """Find the landing point from trajectory"""
        if not trajectory:
            return {'latitude': 0.0, 'longitude': 0.0, 'altitude': 0.0}
        
        # Find the point where altitude is closest to 0
        landing = min(trajectory, key=lambda p: abs(p['altitude']))
        
        return {
            'latitude': landing['latitude'],
            'longitude': landing['longitude'],
            'altitude': 0.0,
            'impact_velocity': landing['speed'],
            'flight_time': landing['time']
        }
    
    def _calculate_flight_time(self, pos: Tuple[float, float, float], 
                             vel: Tuple[float, float, float]) -> float:
        """Calculate estimated flight time to ground"""
        x, y, z = pos
        vx, vy, vz = vel
        
        if z <= 0:
            return 0.0
        
        # Simplified calculation assuming constant vertical velocity
        if vz < 0:  # Falling
            return abs(z / vz)
        else:  # Rising - calculate time to peak + time to fall
            time_to_peak = vz / self.g
            peak_height = z + (vz**2) / (2 * self.g)
            time_to_fall = math.sqrt(2 * peak_height / self.g)
            return time_to_peak + time_to_fall
    
    def update_parameters(self, mass: float = None, radius: float = None, 
                         drag_coefficient: float = None):
        """Update physical parameters for prediction"""
        if mass is not None:
            self.mass = mass
        if radius is not None:
            self.radius = radius
        if drag_coefficient is not None:
            self.drag_coefficient = drag_coefficient
