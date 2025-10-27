import serial
import serial.tools.list_ports
import json
import time
import logging
from typing import Optional, List, Dict

logger = logging.getLogger(__name__)

class SerialHandler:
    """Handles serial communication with XCTu"""
    
    def __init__(self):
        self.connection: Optional[serial.Serial] = None
        self.is_connected_flag = False
        
    def get_available_ports(self) -> List[Dict[str, str]]:
        """Get list of available serial ports"""
        ports = []
        for port in serial.tools.list_ports.comports():
            ports.append({
                'port': port.device,
                'description': port.description,
                'hwid': port.hwid
            })
        return ports
    
    def connect(self, port: str, baudrate: int = 115200) -> bool:
        """Connect to serial port"""
        try:
            logger.info(f"🔌 Attempting to connect to {port} at {baudrate} baud...")
            
            # Check if port exists
            available_ports = [p.device for p in serial.tools.list_ports.comports()]
            if port not in available_ports:
                logger.error(f"❌ Port {port} not found. Available ports: {available_ports}")
                raise Exception(f"Port {port} not found. Available: {available_ports}")
            
            self.connection = serial.Serial(
                port=port,
                baudrate=baudrate,
                timeout=1,
                parity=serial.PARITY_NONE,
                stopbits=serial.STOPBITS_ONE,
                bytesize=serial.EIGHTBITS
            )
            
            # Give it a moment to initialize
            time.sleep(0.5)
            
            self.is_connected_flag = True
            logger.info(f"✅ Successfully connected to {port} at {baudrate} baud")
            return True
            
        except serial.SerialException as e:
            error_msg = str(e)
            if "Access is denied" in error_msg or "PermissionError" in error_msg:
                logger.error(f"❌ Port {port} is already in use (possibly by Arduino IDE or another program)")
                logger.error(f"   📌 Solution: Close Arduino Serial Monitor and try again")
            elif "could not open port" in error_msg:
                logger.error(f"❌ Could not open port {port}")
                logger.error(f"   📌 Check if XBee is connected and port is correct")
            else:
                logger.error(f"❌ Serial connection error: {error_msg}")
            return False
            
        except Exception as e:
            logger.error(f"❌ Failed to connect to {port}: {e}")
            return False
    
    def disconnect(self):
        """Disconnect from serial port"""
        if self.connection and self.connection.is_open:
            self.connection.close()
        self.is_connected_flag = False
        logger.info("Disconnected from serial port")
    
    def is_connected(self) -> bool:
        """Check if connected to serial port"""
        return self.is_connected_flag and self.connection and self.connection.is_open
    
    def read_data(self) -> Optional[str]:
        """Read data from serial port"""
        if not self.is_connected():
            return None
            
        try:
            if self.connection.in_waiting > 0:
                line = self.connection.readline().decode('utf-8').strip()
                return line
        except Exception as e:
            logger.error(f"Error reading from serial port: {e}")
            self.is_connected_flag = False
        
        return None
