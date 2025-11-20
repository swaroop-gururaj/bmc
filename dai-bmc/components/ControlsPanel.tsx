
import * as React from 'react';
import { FinancialParams, KpiData, ProjectionDataPoint, CustomerEngagement, SalaryDetail } from '../types';
import { ChevronDownIcon, UsersIcon, CurrencyDollarIcon, PencilIcon, PlusCircleIcon, TrashIcon, ListBulletIcon, ArrowUpTrayIcon, ArrowDownTrayIcon } from './icons';
import RevenueTimeline from './RevenueTimeline';

interface InputSliderProps {
  label: string;
  id: keyof Omit<FinancialParams, 'detailedSalaries' | 'engagements'>;
  value: number;
  min: number;
  max: number;
  step: number;
  format: 'currency' | 'percent' | 'number' | 'months' | 'people';
  formatCurrency: (value: number, options?: Intl.NumberFormatOptions) => string;
  onValueChange: (id: keyof Omit<FinancialParams, 'detailedSalaries' | 'engagements'>, value: number) => void;
  disabled?: boolean;
}

const InputSlider: React.FC<InputSliderProps> = ({ label, id, value, min, max, step, format, formatCurrency, onValueChange, disabled }) => {
  const formatValue = (val: number) => {
    switch (format) {
      case 'currency':
        return formatCurrency(val, { notation: 'standard', maximumFractionDigits: 0 });
      case 'percent':
        return `${val}%`;
      case 'months':
        return `${val} mo`;
      case 'people':
        return `${val} ${val === 1 ? 'person' : 'people'}`;
      default:
        return val.toLocaleString();
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex justify-between items-center">
        <label htmlFor={id} className="text-sm font-medium text-slate-700 dark:text-slate-300">{label}</label>
        <span className="text-sm font-semibold text-indigo-600 dark:text-indigo-400">{formatValue(value)}</span>
      </div>
      <input
        type="range"
        id={id}
        name={id}
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onValueChange(id, Number(e.target.value))}
        disabled={disabled}
        className={`w-full h-2 rounded-lg appearance-none accent-indigo-600 ${disabled ? 'bg-slate-200 dark:bg-slate-700 opacity-50 cursor-not-allowed' : 'bg-slate-200 dark:bg-slate-700 cursor-pointer'}`}
      />
    </div>
  );
};

interface InputNumberProps {
    label: string;
    id: keyof Omit<FinancialParams, 'detailedSalaries' | 'engagements'>;
    value: number;
    onValueChange: (id: keyof Omit<FinancialParams, 'detailedSalaries' | 'engagements'>, value: number) => void;
    currency: 'USD' | 'INR';
    conversionRate: number;
    disabled?: boolean;
}

const InputNumber: React.FC<InputNumberProps> = ({ label, id, value, onValueChange, currency, conversionRate, disabled }) => {
    const isINR = currency === 'INR';
    const displayValue = Math.round(isINR ? value * conversionRate : value);
    const symbol = isINR ? '₹' : '$';

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const rawValue = e.target.value === '' ? 0 : parseFloat(e.target.value);
        if (!isNaN(rawValue)) {
            const usdValue = isINR ? rawValue / conversionRate : rawValue;
            onValueChange(id, usdValue);
        }
    };

    return (
        <div className="space-y-1">
            <label htmlFor={id} className="text-xs font-medium text-slate-700 dark:text-slate-300">{label}</label>
            <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-2 flex items-center text-slate-500 dark:text-slate-400 text-xs">{symbol}</span>
                <input
                    type="number"
                    id={id}
                    value={displayValue}
                    onChange={handleChange}
                    disabled={disabled}
                    className={`w-full pl-6 pr-2 py-1.5 text-sm rounded-md border-slate-300 dark:border-slate-600 focus:ring-indigo-500 focus:border-indigo-500 ${disabled ? 'bg-slate-100 dark:bg-slate-700 opacity-60 cursor-not-allowed' : 'bg-slate-100 dark:bg-slate-700'}`}
                />
            </div>
        </div>
    );
};

interface AccordionProps {
    title: string;
    icon: React.ReactNode;
    children: React.ReactNode;
    rollupCost: number;
    formatCurrency: (value: number) => string;
}

const Accordion: React.FC<AccordionProps> = ({ title, icon, children, rollupCost, formatCurrency }) => {
    const [isOpen, setIsOpen] = React.useState(true);

    return (
        <div className="border border-slate-200 dark:border-slate-700 rounded-lg">
            <button
                onClick={() => setIsOpen(!isOpen)}
                className="w-full flex items-center justify-between p-4 text-left font-semibold text-slate-800 dark:text-slate-100 bg-slate-50 dark:bg-slate-800/50 rounded-t-lg hover:bg-slate-100 dark:hover:bg-slate-800 focus:outline-none"
            >
                <div className="flex items-center space-x-3">
                    {icon}
                    <span>{title}</span>
                </div>
                <div className="flex items-center space-x-3">
                    {rollupCost > 0 && <span className="text-sm font-bold text-indigo-500">{formatCurrency(rollupCost)}</span>}
                    <ChevronDownIcon className={`w-5 h-5 transform transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                </div>
            </button>
            {isOpen && <div className="p-4 space-y-4">{children}</div>}
        </div>
    );
};


interface ControlsPanelProps {
  params: FinancialParams;
  panelWidth: number;
  isSticky: boolean;
  onParamChange: (key: keyof Omit<FinancialParams, 'detailedSalaries' | 'engagements'>, value: number) => void;
  onSalariesButtonClick: () => void;
  currency: 'USD' | 'INR';
  setCurrency: (c: 'USD' | 'INR') => void;
  conversionRate: number;
  setConversionRate: (r: number) => void;
  formatCurrency: (value: number, options?: Intl.NumberFormatOptions) => string;
  projectionData: ProjectionDataPoint[];
  kpiData: KpiData | null;
  customerEngagements: CustomerEngagement[];
  onOpenTimelineDetailModal: (date: {month: number, year: number}) => void;
  onAddCustomerClick: () => void;
  onClearEngagementsClick: () => void;
  onViewEngagementsClick: () => void;
  startYear: number;
  isEditMode: boolean;
}

const ControlsPanel: React.FC<ControlsPanelProps> = ({ params, panelWidth, isSticky, onParamChange, onSalariesButtonClick, currency, setCurrency, conversionRate, setConversionRate, formatCurrency, projectionData, kpiData, customerEngagements, onOpenTimelineDetailModal, onAddCustomerClick, onClearEngagementsClick, onViewEngagementsClick, startYear, isEditMode }) => {
  
  const activeSalariesInfo = React.useMemo(() => {
    const activeSalaries = params.detailedSalaries.filter(s => s.hasStarted);
    const totalCost = activeSalaries.reduce((sum, s) => sum + s.salary, 0);
    const aggregatedRoles = activeSalaries.reduce((acc, role) => {
        acc[role.role] = (acc[role.role] || 0) + 1;
        return acc;
    }, {} as Record<string, number>);
    const displayList = Object.entries(aggregatedRoles).map(([role, count]) => (count as number) > 1 ? `${role} (${count})` : role).join(', ');
    return { totalCost, displayList, count: activeSalaries.length };
  }, [params.detailedSalaries]);

  const upcomingHiresInfo = React.useMemo(() => {
    const upcoming = params.detailedSalaries.filter(s => !s.hasStarted && s.startDate);
    const hiresByYear: { [year: number]: number } = { [startYear]: 0, [startYear + 1]: 0, [startYear + 2]: 0 };
    upcoming.forEach(s => {
        if (s.startDate && s.startDate.year in hiresByYear) {
            hiresByYear[s.startDate.year]++;
        }
    });
    return { hiresByYear };
  }, [params.detailedSalaries, startYear]);

  const runningCostsRollup = activeSalariesInfo.totalCost + params.annualInfraCost + params.annualTravelBudget + params.annualProductDesignCost + params.annualLegalCost + params.annualAdminCost;
  
  const useWrappedLayout = panelWidth < 500;

  return (
    <div className={`bg-white dark:bg-slate-800 p-4 sm:p-6 rounded-xl shadow-lg space-y-6 ${isSticky ? 'sticky top-36' : ''}`}>
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">Model Inputs</h2>
        
        <div className="flex items-center space-x-4">
            <div className="inline-flex rounded-md shadow-sm" role="group">
                <button type="button" onClick={() => setCurrency('USD')} className={`px-4 py-2 text-sm font-medium border rounded-l-lg ${currency === 'USD' ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white border-slate-300 dark:border-slate-600'}`}>USD</button>
                <button type="button" onClick={() => setCurrency('INR')} className={`px-4 py-2 text-sm font-medium border-t border-b border-r rounded-r-lg ${currency === 'INR' ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white border-slate-300 dark:border-slate-600'}`}>INR</button>
            </div>
            {currency === 'INR' && (
                <div className="flex items-center space-x-2">
                    <span className="text-sm">@</span>
                    <input type="number" value={conversionRate} onChange={(e) => setConversionRate(Number(e.target.value))} className="w-16 p-1.5 text-sm rounded-md border-slate-300 dark:border-slate-600 focus:ring-indigo-500 focus:border-indigo-500 bg-slate-100 dark:bg-slate-700" />
                </div>
            )}
        </div>

        <Accordion title="Running Costs" icon={<CurrencyDollarIcon className="w-5 h-5 text-red-500" />} rollupCost={runningCostsRollup} formatCurrency={formatCurrency}>
            <div className="space-y-2">
                <div className="flex justify-between items-center">
                    <span className="text-sm font-medium text-slate-700 dark:text-slate-300">Total Salary Cost</span>
                    <div className="flex items-center space-x-2">
                        <span className="text-sm font-semibold text-indigo-600 dark:text-indigo-400">{formatCurrency(activeSalariesInfo.totalCost)}/yr</span>
                        <button onClick={onSalariesButtonClick} className="text-slate-500 dark:text-slate-400 p-1 rounded-full focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 dark:focus:ring-offset-slate-800 hover:text-indigo-600 dark:hover:text-indigo-400" aria-label="Edit Salaries">
                           <PencilIcon className="w-4 h-4" />
                        </button>
                    </div>
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 pl-1 space-y-2">
                    <div>
                        <p className="font-semibold">Active Team ({activeSalariesInfo.count}):</p>
                        <p className="truncate">{activeSalariesInfo.displayList || 'None'}</p>
                    </div>
                     <div>
                        <p className="font-semibold">Upcoming Hires:</p>
                        <div className="flex space-x-4">
                             {Object.entries(upcomingHiresInfo.hiresByYear).map(([year, count]) => (
                                <p key={year}>{year}: <span className="font-bold">{count}</span></p>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
            
            <div className={`grid ${useWrappedLayout ? 'grid-cols-3' : 'grid-cols-5'} gap-4`}>
                <InputNumber label="Product Design" id="annualProductDesignCost" value={params.annualProductDesignCost} onValueChange={onParamChange} currency={currency} conversionRate={conversionRate} disabled={false} />
                <InputNumber label="Legal" id="annualLegalCost" value={params.annualLegalCost} onValueChange={onParamChange} currency={currency} conversionRate={conversionRate} disabled={false} />
                <InputNumber label="Admin" id="annualAdminCost" value={params.annualAdminCost} onValueChange={onParamChange} currency={currency} conversionRate={conversionRate} disabled={false} />
                <InputNumber label="Annual Infra" id="annualInfraCost" value={params.annualInfraCost} onValueChange={onParamChange} currency={currency} conversionRate={conversionRate} disabled={false} />
                <InputNumber label="Annual Travel" id="annualTravelBudget" value={params.annualTravelBudget} onValueChange={onParamChange} currency={currency} conversionRate={conversionRate} disabled={false} />
            </div>

        </Accordion>
        
        <div className="space-y-3">
            <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                    <CurrencyDollarIcon className="w-5 h-5 text-green-500" />
                    <h3 className="font-semibold text-slate-800 dark:text-slate-100">Revenue & Customer Growth</h3>
                </div>
                <div className="flex items-center space-x-2">
                    <button onClick={onViewEngagementsClick} className="p-1.5 rounded-full focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 dark:focus:ring-offset-slate-800 text-slate-500 hover:text-indigo-600 dark:text-slate-400 dark:hover:text-indigo-400" aria-label="View Engagements">
                        <ListBulletIcon className="w-5 h-5" />
                    </button>
                    <button onClick={onAddCustomerClick} className="p-1.5 rounded-full focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 dark:focus:ring-offset-slate-800 text-slate-500 hover:text-indigo-600 dark:text-slate-400 dark:hover:text-indigo-400" aria-label="Add Customer">
                        <PlusCircleIcon className="w-5 h-5" />
                    </button>
                    <button onClick={onClearEngagementsClick} className="p-1.5 rounded-full focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 dark:focus:ring-offset-slate-800 text-slate-500 hover:text-red-600 dark:text-slate-400 dark:hover:text-red-400" aria-label="Clear Table">
                        <TrashIcon className="w-5 h-5" />
                    </button>
                </div>
            </div>
             <RevenueTimeline 
                engagements={customerEngagements}
                onCellClick={onOpenTimelineDetailModal}
                formatCurrency={formatCurrency}
                startYear={2026}
                numYears={3}
            />
        </div>
    </div>
  );
};

export default ControlsPanel;