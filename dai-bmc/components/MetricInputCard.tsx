
import * as React from 'react';
import { FinancialParams } from '../types';

interface MetricInputCardProps {
  title: string;
  id: keyof Omit<FinancialParams, 'detailedSalaries'>;
  value: number;
  onValueChange: (id: keyof Omit<FinancialParams, 'detailedSalaries'>, value: number) => void;
  currency: 'USD' | 'INR';
  conversionRate: number;
  format: 'currency' | 'percent' | 'number';
  icon: React.ReactNode;
  step?: number;
}

const MetricInputCard: React.FC<MetricInputCardProps> = ({ title, id, value, onValueChange, currency, conversionRate, format, icon, step = 1 }) => {
    const isINR = currency === 'INR';
    const isCurrency = format === 'currency';
    
    const displayValue = isCurrency ? Math.round(isINR ? value * conversionRate : value) : value;

    const symbol = isCurrency ? (isINR ? '₹' : '$') : '';
    const suffix = format === 'percent' ? '%' : '';

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const rawValue = e.target.value === '' ? 0 : parseFloat(e.target.value);
        if (!isNaN(rawValue)) {
            if (isCurrency) {
                const usdValue = isINR ? rawValue / conversionRate : rawValue;
                onValueChange(id, usdValue);
            } else {
                onValueChange(id, rawValue);
            }
        }
    };

    return (
        <div className="bg-white dark:bg-slate-800 p-4 rounded-xl shadow-lg flex flex-col justify-between group">
            <div className="flex justify-between items-start">
                <h4 className="text-sm font-medium text-slate-500 dark:text-slate-400">{title}</h4>
            </div>
            <div className="flex items-end justify-between mt-2">
                 <div className="relative w-2/3">
                    {symbol && <span className="absolute inset-y-0 left-0 pl-2 flex items-center text-slate-500 dark:text-slate-400 text-sm">{symbol}</span>}
                    <input
                        type="number"
                        id={id}
                        value={displayValue}
                        onChange={handleChange}
                        step={step}
                        className={`w-full pr-2 py-1 text-2xl font-bold bg-transparent text-slate-900 dark:text-white focus:outline-none rounded-md ${symbol ? 'pl-5' : 'pl-2'} ${suffix ? 'pr-6' : 'pr-2'}`}
                    />
                    {suffix && <span className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-500 dark:text-slate-400 text-sm">{suffix}</span>}
                </div>
                {icon}
            </div>
        </div>
    );
};

export default MetricInputCard;