
import * as React from 'react';
import { InformationCircleIcon } from './icons';
import { YearlyValues } from '../types';

interface KpiCardProps {
  title: string;
  value: number | string | YearlyValues;
  icon: React.ReactNode;
  tooltip?: string;
  formatCurrency?: (value: number) => string;
  onClick?: () => void;
}

const KpiCard: React.FC<KpiCardProps> = ({ title, value, icon, tooltip, formatCurrency, onClick }) => {
  const formatSingleValue = () => {
    if (typeof value === 'string') return value;
    if (typeof value !== 'number') return 'N/A'; // Should not happen for single values
    if (formatCurrency) {
        return formatCurrency(value);
    }
    return new Intl.NumberFormat('en-US', {
        notation: 'compact',
        maximumFractionDigits: 0,
    }).format(value);
  };
  
  const isYearly = typeof value === 'object' && value !== null && !Array.isArray(value);

  const cardContent = (
    <>
      <div className="flex justify-between items-start">
        {icon}
        {tooltip && (
          <div className="relative">
            <InformationCircleIcon className="h-5 w-5 text-slate-400 dark:text-slate-500" />
            <div className="absolute bottom-full mb-2 w-48 bg-slate-800 text-white text-xs rounded py-1 px-2 opacity-0 group-hover:opacity-100 transition-opacity duration-300 z-10 -translate-x-1/2 left-1/2">
              {tooltip}
              <svg className="absolute text-slate-800 h-2 w-full left-0 top-full" x="0px" y="0px" viewBox="0 0 255 255"><polygon className="fill-current" points="0,0 127.5,127.5 255,0"/></svg>
            </div>
          </div>
        )}
      </div>
      <h4 className="text-sm font-bold text-slate-500 dark:text-slate-400 mt-2">{title}</h4>
      <div className="mt-1">
          {isYearly ? (
            <div className="flex flex-col items-start w-full space-y-0.5">
              {(Object.entries(value as YearlyValues)).map(([year, val]) => (
                <div key={year} className="flex items-baseline justify-between w-full">
                  <span className="text-sm font-medium text-slate-500 dark:text-slate-400">{year}</span>
                  <span className="text-base md:text-lg font-medium text-slate-800 dark:text-slate-100">
                    {formatCurrency ? formatCurrency(val) : val.toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xl md:text-2xl font-semibold text-slate-900 dark:text-white">
              {formatSingleValue()}
            </p>
          )}
      </div>
    </>
  );

  const commonClasses = "bg-white dark:bg-slate-800 p-4 rounded-xl shadow-lg flex flex-col group h-full text-left";

  if (onClick) {
    return (
      <button onClick={onClick} className={`${commonClasses} hover:ring-2 hover:ring-indigo-500 transition-shadow`}>
        {cardContent}
      </button>
    );
  }

  return (
    <div className={commonClasses}>
      {cardContent}
    </div>
  );
};

export default KpiCard;
