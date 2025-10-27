import React from 'react';
import './NavigationTabs.css';

const NavigationTabs = ({ activeTab, onTabChange }) => {
  const tabs = [
    { id: 'overview', label: 'Overview' },
    { id: 'flight', label: 'Flight Data' },
    { id: 'sensors', label: 'Sensors' },
    { id: 'orientation', label: 'Orientation' },
    { id: 'trajectory', label: 'Trajectory' }
  ];

  return (
    <div className="navigation-tabs">
      {tabs.map((tab) => (
        <button
          key={tab.id}
          className={`nav-tab ${activeTab === tab.id ? 'active' : ''}`}
          onClick={() => onTabChange(tab.id)}
        >
          <span className="nav-tab-label">{tab.label}</span>
        </button>
      ))}
    </div>
  );
};

export default NavigationTabs;
