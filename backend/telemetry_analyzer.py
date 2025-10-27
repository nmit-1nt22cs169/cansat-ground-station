"""
Real-time Analysis Module for CanSat Ground Station
Calculates statistics and performs analysis on telemetry data
"""
import math
from datetime import datetime

class TelemetryAnalyzer:
    def __init__(self):
        self.history = []
        self.max_history = 1000
        
    def add_packet(self, packet):
        """Add a packet to history"""
        self.history.append(packet)
        if len(self.history) > self.max_history:
            self.history.pop(0)
    
    def calculate_statistics(self, current_packet, packet_count):
        """
        Calculate real-time statistics from telemetry data
        
        Returns:
            Dictionary with analysis results
        """
        if not self.history or len(self.history) == 0:
            return self._empty_stats()
        
        total_received = len(self.history)
        lost_packets = max(0, packet_count - total_received)
        success_rate = (total_received / packet_count * 100) if packet_count > 0 else 100
        
        # Calculate data rate (last 20 packets)
        data_rate = self._calculate_data_rate()
        
        # Detect anomalies
        anomalies = self._detect_anomalies(current_packet)
        
        # Calculate descent rate
        descent_rate = self._calculate_descent_rate()
        
        # Estimate landing time
        landing_prediction = self._predict_landing(current_packet)
        
        return {
            'totalPackets': packet_count,
            'receivedPackets': total_received,
            'lostPackets': lost_packets,
            'successRate': round(success_rate, 2),
            'dataRate': data_rate,
            'anomalies': anomalies,
            'descentRate': descent_rate,
            'landingPrediction': landing_prediction,
            'timestamp': datetime.now().isoformat()
        }
    
    def _empty_stats(self):
        """Return empty statistics"""
        return {
            'totalPackets': 0,
            'receivedPackets': 0,
            'lostPackets': 0,
            'successRate': 100,
            'dataRate': 0,
            'anomalies': [],
            'descentRate': 0,
            'landingPrediction': None,
            'timestamp': datetime.now().isoformat()
        }
    
    def _calculate_data_rate(self):
        """Calculate packets per second"""
        if len(self.history) < 10:
            return 0
        
        recent = self.history[-20:]
        if len(recent) < 2:
            return 0
        
        first_time = recent[0].get('missionTime', 0)
        last_time = recent[-1].get('missionTime', 0)
        time_diff = last_time - first_time
        
        if time_diff > 0:
            return round(len(recent) / time_diff, 2)
        return 0
    
    def _detect_anomalies(self, current_packet):
        """Detect anomalies in telemetry data"""
        anomalies = []
        
        if not current_packet:
            return anomalies
        
        # Check temperature
        temp = current_packet.get('temperature', 0)
        if temp < -50 or temp > 85:
            anomalies.append({
                'type': 'temperature',
                'severity': 'high',
                'message': f'Temperature out of range: {temp}°C',
                'value': temp
            })
        
        # Check pressure (altitude correlation)
        pressure = current_packet.get('pressure', 0)
        if pressure < 10 or pressure > 110:
            anomalies.append({
                'type': 'pressure',
                'severity': 'medium',
                'message': f'Unusual pressure reading: {pressure} kPa',
                'value': pressure
            })
        
        # Check battery voltage
        voltage = current_packet.get('voltage', 0)
        if voltage < 4.0:
            anomalies.append({
                'type': 'battery',
                'severity': 'critical' if voltage < 3.7 else 'high',
                'message': f'Low battery voltage: {voltage}V',
                'value': voltage
            })
        
        # Check altitude for rapid changes
        if len(self.history) >= 5:
            recent_alts = [p.get('altitude', 0) for p in self.history[-5:]]
            if len(recent_alts) >= 2:
                alt_change = abs(recent_alts[-1] - recent_alts[-2])
                if alt_change > 100:  # More than 100m change between packets
                    anomalies.append({
                        'type': 'altitude',
                        'severity': 'medium',
                        'message': f'Rapid altitude change: {alt_change:.1f}m',
                        'value': alt_change
                    })
        
        return anomalies
    
    def _calculate_descent_rate(self):
        """Calculate current descent rate in m/s"""
        if len(self.history) < 5:
            return 0
        
        recent = self.history[-5:]
        altitudes = [p.get('altitude', 0) for p in recent]
        times = [p.get('missionTime', 0) for p in recent]
        
        if len(altitudes) >= 2 and len(times) >= 2:
            alt_diff = altitudes[0] - altitudes[-1]  # Positive if descending
            time_diff = times[-1] - times[0]
            
            if time_diff > 0:
                descent_rate = alt_diff / time_diff
                return round(descent_rate, 2)
        
        return 0
    
    def _predict_landing(self, current_packet):
        """Predict landing time and location"""
        if not current_packet or len(self.history) < 10:
            return None
        
        current_alt = current_packet.get('altitude', 0)
        descent_rate = self._calculate_descent_rate()
        
        if descent_rate <= 0 or current_alt <= 0:
            return None
        
        # Estimate time to landing
        time_to_landing = current_alt / descent_rate
        
        # Get GPS coordinates for drift calculation
        lat = current_packet.get('latitude', 0)
        lon = current_packet.get('longitude', 0)
        
        return {
            'estimatedTime': round(time_to_landing, 1),
            'currentAltitude': round(current_alt, 1),
            'descentRate': descent_rate,
            'estimatedLandingLat': lat,  # Simplified - actual would need wind data
            'estimatedLandingLon': lon,
            'confidence': 'medium'
        }
    
    def reset(self):
        """Reset analyzer"""
        self.history = []
