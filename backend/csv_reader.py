import csv
import time
from typing import List, Dict, Any, Generator
import logging
import os

logger = logging.getLogger(__name__)

class CSVDataReader:
    """Reads telemetry data from CSV files"""
    
    def __init__(self, csv_file_path: str):
        """Initialize with the path to the CSV file"""
        self.csv_file_path = csv_file_path
        self.current_line = 0
        self.headers = []
        
        # Check if file exists
        if not os.path.exists(csv_file_path):
            raise FileNotFoundError(f"CSV file not found: {csv_file_path}")
            
        # Read headers from file
        try:
            with open(csv_file_path, 'r') as f:
                reader = csv.reader(f)
                self.headers = next(reader)
                logger.info(f"CSV headers: {self.headers}")
        except Exception as e:
            logger.error(f"Error reading CSV headers: {e}")
            raise
            
    def read_next_row(self) -> Dict[str, Any]:
        """Read the next row of data from the CSV file"""
        try:
            with open(self.csv_file_path, 'r') as f:
                reader = csv.reader(f)
                # Skip header row
                next(reader)
                
                # Skip rows we've already processed
                for _ in range(self.current_line):
                    next(reader)
                
                try:
                    row = next(reader)
                    self.current_line += 1
                    
                    # Convert row to dict with headers as keys
                    data = {}
                    for i, value in enumerate(row):
                        if i < len(self.headers):
                            data[self.headers[i]] = value
                            
                    return data
                except StopIteration:
                    # End of file reached, reset to beginning for continuous replay
                    self.current_line = 0
                    logger.info("End of CSV file reached, resetting to beginning")
                    return self.read_next_row()
                    
        except Exception as e:
            logger.error(f"Error reading CSV row: {e}")
            return {}
            
    def stream_data(self, delay_seconds: float = 1.0) -> Generator[Dict[str, Any], None, None]:
        """Stream data from CSV with specified delay between rows"""
        while True:
            yield self.read_next_row()
            time.sleep(delay_seconds)
            
    def get_all_data(self) -> List[Dict[str, Any]]:
        """Read all data from the CSV file at once"""
        all_data = []
        try:
            with open(self.csv_file_path, 'r') as f:
                reader = csv.DictReader(f)
                for row in reader:
                    all_data.append(row)
            return all_data
        except Exception as e:
            logger.error(f"Error reading all CSV data: {e}")
            return []