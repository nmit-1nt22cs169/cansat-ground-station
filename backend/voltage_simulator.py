"""
Voltage Simulator for CanSat Ground Station
Simulates battery voltage decay over mission time
"""
import time
from datetime import datetime

class VoltageSimulator:
    def __init__(self):
        self.start_voltage = 7.9  # Starting voltage
        self.end_voltage = 3.5    # Final voltage after 2 hours
        self.mission_start_time = None
        self.total_mission_duration = 2 * 60 * 60  # 2 hours in seconds
        self.drop_interval = 15 * 60  # 15 minutes in seconds
        self.voltage_drop_per_interval = 0.4  # Drop 0.4V every 15 minutes
        
    def reset(self):
        """Reset the voltage simulator"""
        self.mission_start_time = None
        
    def start_mission(self):
        """Start the mission timer"""
        if self.mission_start_time is None:
            self.mission_start_time = time.time()
            
    def get_voltage(self, mission_time_seconds=None):
        """
        Calculate current voltage based on mission time
        
        Args:
            mission_time_seconds: Mission time in seconds (optional, will use elapsed time if not provided)
            
        Returns:
            Current voltage value
        """
        # If mission hasn't started, return starting voltage
        if self.mission_start_time is None:
            return self.start_voltage
            
        # Calculate elapsed time
        if mission_time_seconds is not None:
            elapsed = mission_time_seconds
        else:
            elapsed = time.time() - self.mission_start_time
            
        # Calculate voltage based on time intervals
        # Every 15 minutes (900 seconds), drop 0.4V
        intervals_passed = int(elapsed / self.drop_interval)
        voltage_drop = intervals_passed * self.voltage_drop_per_interval
        
        # Calculate current voltage
        current_voltage = self.start_voltage - voltage_drop
        
        # Ensure voltage doesn't go below end voltage
        current_voltage = max(current_voltage, self.end_voltage)
        
        # Ensure voltage doesn't exceed start voltage
        current_voltage = min(current_voltage, self.start_voltage)
        
        return round(current_voltage, 2)
    
    def get_voltage_percentage(self, mission_time_seconds=None):
        """
        Get battery percentage based on current voltage
        
        Returns:
            Battery percentage (0-100)
        """
        current_voltage = self.get_voltage(mission_time_seconds)
        voltage_range = self.start_voltage - self.end_voltage
        remaining_voltage = current_voltage - self.end_voltage
        
        percentage = (remaining_voltage / voltage_range) * 100
        return max(0, min(100, round(percentage, 1)))
    
    def get_voltage_info(self, mission_time_seconds=None):
        """
        Get comprehensive voltage information
        
        Returns:
            Dictionary with voltage, percentage, and status
        """
        voltage = self.get_voltage(mission_time_seconds)
        percentage = self.get_voltage_percentage(mission_time_seconds)
        
        # Determine status
        if percentage > 75:
            status = "GOOD"
        elif percentage > 50:
            status = "MODERATE"
        elif percentage > 25:
            status = "LOW"
        else:
            status = "CRITICAL"
            
        return {
            'voltage': voltage,
            'percentage': percentage,
            'status': status,
            'startVoltage': self.start_voltage,
            'endVoltage': self.end_voltage
        }
