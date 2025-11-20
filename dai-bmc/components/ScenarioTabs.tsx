import * as React from 'react';

type TabKey = 'manage';

interface ScenarioTabsProps {
  activeTab: TabKey;
  onChange: (tab: TabKey) => void;
}

const ScenarioTabs: React.FC<ScenarioTabsProps> = ({ activeTab, onChange }) => {
  const tabs: Array<{ key: TabKey; label: string }> = [
    { key: 'manage', label: 'My Models & Favorites' },
  ];

  return (
    <div className="flex rounded-lg border border-slate-700 overflow-hidden w-fit">
      {tabs.map((tab) => (
        <button
          key={tab.key}
          onClick={() => onChange(tab.key)}
          className={`px-4 py-2 text-sm font-semibold transition ${
            activeTab === tab.key
              ? 'bg-white/10 text-white shadow-inner'
              : 'text-slate-400 hover:text-white hover:bg-white/5'
          }`}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
};

export type { TabKey };
export default ScenarioTabs;


