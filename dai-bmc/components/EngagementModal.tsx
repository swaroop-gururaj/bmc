
import * as React from 'react';
import { CustomerEngagement } from '../types';

interface EngagementModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (engagement: Omit<CustomerEngagement, 'id'> & { id?: string }) => void;
  selectedDate: { month: number, year: number } | null;
  engagementToEdit?: CustomerEngagement | null;
  currency: 'USD' | 'INR';
  conversionRate: number;
  startYear: number;
}

const defaultFormData = {
    customerName: '',
    industry: '',
    category: 'Target' as CustomerEngagement['category'],
    appsDeployed: 1,
    engagementMonth: 1,
    engagementYear: 2026,
    pocMonth: 1,
    pocYear: 2026,
    subscriptionStartMonth: 1,
    subscriptionStartYear: 2026,
    pocRevenue: 50000,
    platformSubscription: 180000,
    appSubscription: 24000,
};

const EngagementModal: React.FC<EngagementModalProps> = ({ isOpen, onClose, onSave, selectedDate, engagementToEdit, currency, conversionRate, startYear }) => {
  const [formData, setFormData] = React.useState(defaultFormData);
  
  const isEditing = !!engagementToEdit;

  React.useEffect(() => {
    if (isOpen) {
      if (isEditing) {
        setFormData({
          customerName: engagementToEdit.customerName,
          industry: engagementToEdit.industry,
          category: engagementToEdit.category,
          engagementMonth: engagementToEdit.engagementDate.month,
          engagementYear: engagementToEdit.engagementDate.year,
          pocMonth: engagementToEdit.pocDate.month,
          pocYear: engagementToEdit.pocDate.year,
          pocRevenue: engagementToEdit.pocRevenue,
          appsDeployed: engagementToEdit.appsDeployed,
          subscriptionStartMonth: engagementToEdit.subscriptionStartDate.month,
          subscriptionStartYear: engagementToEdit.subscriptionStartDate.year,
          platformSubscription: engagementToEdit.platformSubscription,
          appSubscription: engagementToEdit.appSubscription,
        });
      } else {
        const dateToUse = selectedDate || { month: 1, year: startYear };
        setFormData({
            ...defaultFormData,
            engagementMonth: dateToUse.month,
            engagementYear: dateToUse.year,
            pocMonth: dateToUse.month,
            pocYear: dateToUse.year,
            subscriptionStartMonth: dateToUse.month,
            subscriptionStartYear: dateToUse.year,
        });
      }
    }
  }, [isOpen, selectedDate, engagementToEdit, isEditing, startYear]);

  if (!isOpen) return null;

  const handleInputChange = (field: string, value: string | number) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };
  
  const handleCurrencyChange = (field: 'pocRevenue' | 'platformSubscription' | 'appSubscription', displayValue: number) => {
    const usdValue = currency === 'INR' ? displayValue / conversionRate : displayValue;
    handleInputChange(field, usdValue);
  };
  
  const getDisplayCurrencyValue = (usdValue: number) => {
      return Math.round(currency === 'INR' ? usdValue * conversionRate : usdValue);
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const newEngagement = {
      customerName: formData.customerName,
      industry: formData.industry,
      category: formData.category,
      engagementDate: { month: Number(formData.engagementMonth), year: Number(formData.engagementYear) },
      pocDate: { month: Number(formData.pocMonth), year: Number(formData.pocYear) },
      pocRevenue: formData.pocRevenue,
      appsDeployed: Number(formData.appsDeployed),
      subscriptionStartDate: { month: Number(formData.subscriptionStartMonth), year: Number(formData.subscriptionStartYear) },
      platformSubscription: formData.platformSubscription,
      appSubscription: formData.appSubscription,
    };
    onSave({ ...newEngagement, id: engagementToEdit?.id });
  };

  const months = Array.from({ length: 12 }, (_, i) => i + 1);
  const years = [2026, 2027, 2028, 2029, 2030];
  const categories: CustomerEngagement['category'][] = ['Target', 'Qualified', 'Engaged', 'Acquired'];
  
  const renderDateField = (label: string, monthField: keyof typeof formData, yearField: keyof typeof formData) => (
      <div className="flex flex-col">
          <label className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">{label}</label>
          <div className="flex space-x-2">
              <select value={formData[monthField]} onChange={e => handleInputChange(monthField as string, Number(e.target.value))} className="w-full p-2 bg-slate-100 dark:bg-slate-700 rounded-md border-slate-300 dark:border-slate-600">
                  {months.map(m => <option key={m} value={m}>{m}</option>)}
              </select>
              <select value={formData[yearField]} onChange={e => handleInputChange(yearField as string, Number(e.target.value))} className="w-full p-2 bg-slate-100 dark:bg-slate-700 rounded-md border-slate-300 dark:border-slate-600">
                  {years.map(y => <option key={y} value={y}>{y}</option>)}
              </select>
          </div>
      </div>
  );

  const renderCurrencyField = (label: string, field: 'pocRevenue' | 'platformSubscription' | 'appSubscription') => (
      <div className="flex flex-col">
          <label htmlFor={field} className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">{label} ({currency})</label>
           <input
                type="number"
                id={field}
                value={getDisplayCurrencyValue(formData[field])}
                onChange={(e) => handleCurrencyChange(field, Number(e.target.value))}
                className="w-full p-2 bg-slate-100 dark:bg-slate-700 rounded-md border-slate-300 dark:border-slate-600"
            />
      </div>
  );

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex justify-center items-center p-4">
      <form onSubmit={handleSubmit} className="bg-white dark:bg-slate-800 rounded-lg shadow-xl w-full max-w-lg max-h-[90vh] flex flex-col">
        <div className="p-6 border-b border-slate-200 dark:border-slate-700">
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                {isEditing ? 'Edit Customer Engagement' : 'Add Customer Engagement'}
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {isEditing 
                ? `Editing ${engagementToEdit.customerName}` 
                : (selectedDate ? `For ${selectedDate.month}/${selectedDate.year}` : 'New Engagement')
              }
            </p>
        </div>
        <div className="p-6 space-y-4 overflow-y-auto">
            <div>
                <label htmlFor="customerName" className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-1 block">Customer Name</label>
                <input
                    type="text"
                    id="customerName"
                    value={formData.customerName}
                    onChange={(e) => handleInputChange('customerName', e.target.value)}
                    className="w-full p-2 bg-slate-100 dark:bg-slate-700 rounded-md border-slate-300 dark:border-slate-600"
                    required
                />
            </div>
             <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                 <div>
                    <label htmlFor="industry" className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-1 block">Industry</label>
                    <input
                        type="text"
                        id="industry"
                        value={formData.industry}
                        onChange={(e) => handleInputChange('industry', e.target.value)}
                        className="w-full p-2 bg-slate-100 dark:bg-slate-700 rounded-md border-slate-300 dark:border-slate-600"
                    />
                </div>
                 <div>
                    <label htmlFor="category" className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-1 block">Category</label>
                     <select id="category" value={formData.category} onChange={e => handleInputChange('category', e.target.value)} className="w-full p-2 bg-slate-100 dark:bg-slate-700 rounded-md border-slate-300 dark:border-slate-600">
                        {categories.map(c => <option key={c} value={c}>{c}</option>)}
                    </select>
                </div>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {renderDateField("Engagement Date", "engagementMonth", "engagementYear")}
                {renderDateField("POC Date", "pocMonth", "pocYear")}
                {renderCurrencyField("POC Revenue", "pocRevenue")}
                <div>
                     <label htmlFor="appsDeployed" className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-1 block">Number of Apps</label>
                    <input
                        type="number"
                        id="appsDeployed"
                        value={formData.appsDeployed}
                        onChange={(e) => handleInputChange('appsDeployed', Number(e.target.value))}
                        className="w-full p-2 bg-slate-100 dark:bg-slate-700 rounded-md border-slate-300 dark:border-slate-600"
                        min="0"
                    />
                </div>
                {renderDateField("Subscription Start", "subscriptionStartMonth", "subscriptionStartYear")}
                {renderCurrencyField("Platform Subscription (Ann.)", "platformSubscription")}
                {renderCurrencyField("App Subscription (Ann.)", "appSubscription")}

            </div>
        </div>
        <div className="p-4 bg-slate-50 dark:bg-slate-900/50 border-t border-slate-200 dark:border-slate-700 flex justify-end space-x-3">
          <button type="button" onClick={onClose} className="px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-md hover:bg-slate-50 dark:hover:bg-slate-600">
            Cancel
          </button>
          <button type="submit" className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 rounded-md hover:bg-indigo-700">
            {isEditing ? 'Save Changes' : 'Save Engagement'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default EngagementModal;