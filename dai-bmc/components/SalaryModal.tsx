
import * as React from 'react';
import { SalaryDetail } from '../types';
import { v4 as uuidv4 } from 'uuid';
import { TrashIcon, PlusCircleIcon } from './icons';

interface SalaryModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialSalaries: SalaryDetail[];
  onSave: (salaries: SalaryDetail[]) => void;
  currency: 'USD' | 'INR';
  conversionRate: number;
}

const SalaryModal: React.FC<SalaryModalProps> = ({ isOpen, onClose, initialSalaries, onSave, currency, conversionRate }) => {
  const [salaries, setSalaries] = React.useState<SalaryDetail[]>([]);

  React.useEffect(() => {
    // Deep copy to avoid mutating props
    setSalaries(JSON.parse(JSON.stringify(initialSalaries)));
  }, [initialSalaries, isOpen]);

  if (!isOpen) return null;

  const handleSalaryChange = (id: string, field: keyof SalaryDetail, value: any) => {
    setSalaries(currentSalaries =>
      currentSalaries.map(s => {
        if (s.id === id) {
            if (field === 'salary' && typeof value === 'number') {
              const usdValue = currency === 'INR' ? value / conversionRate : value;
              return { ...s, salary: usdValue };
            }
            if(field === 'startDate') {
                return { ...s, startDate: { ...s.startDate, ...value } };
            }
            return { ...s, [field]: value };
        }
        return s;
      })
    );
  };
  

  const handleAddRole = (type: 'engineer' | 'overhead') => {
    const newRole: SalaryDetail = {
      id: uuidv4(),
      role: type === 'engineer' ? 'New Tech Role' : 'New Role',
      salary: type === 'engineer' ? 60000 : 90000,
      type,
      hasStarted: false,
      startDate: { month: 1, year: 2026 },
    };
    setSalaries(current => [...current, newRole]);
  };

  const handleRemoveRole = (id: string) => {
    setSalaries(current => current.filter(s => s.id !== id));
  };

  const handleSave = () => {
    onSave(salaries);
    onClose();
  };
  
  const months = Array.from({ length: 12 }, (_, i) => i + 1);
  const years = [2026, 2027, 2028, 2029, 2030];

  const renderSalaryTable = (title: string, data: SalaryDetail[], type: 'engineer' | 'overhead') => {
    const isINR = currency === 'INR';

    return (
        <div>
            <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-200 mb-2">{title}</h3>
            <div className="overflow-x-auto border border-slate-200 dark:border-slate-700 rounded-lg">
                <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-700">
                    <thead className="bg-slate-50 dark:bg-slate-700">
                        <tr>
                            <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-300 uppercase tracking-wider">Role</th>
                            <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-300 uppercase tracking-wider">Annual Salary ({currency})</th>
                            <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-300 uppercase tracking-wider">Start Date</th>
                            <th scope="col" className="relative px-4 py-3"><span className="sr-only">Actions</span></th>
                        </tr>
                    </thead>
                    <tbody className="bg-white dark:bg-slate-800 divide-y divide-slate-200 dark:divide-slate-700">
                        {data.map(person => {
                            const displaySalary = Math.round(isINR ? person.salary * conversionRate : person.salary);
                            
                            return (
                                <tr key={person.id}>
                                    <td className="px-4 py-2 whitespace-nowrap align-top">
                                        <input
                                            type="text"
                                            value={person.role}
                                            onChange={(e) => handleSalaryChange(person.id, 'role', e.target.value)}
                                            className="w-full bg-transparent dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-indigo-500 rounded px-2 py-1"
                                        />
                                    </td>
                                    <td className="px-4 py-2 whitespace-nowrap align-top">
                                        <input
                                            type="number"
                                            value={displaySalary}
                                            onChange={(e) => handleSalaryChange(person.id, 'salary', Number(e.target.value))}
                                            className="w-full bg-transparent dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-indigo-500 rounded px-2 py-1"
                                            step={isINR ? "50000" : "1000"}
                                        />
                                    </td>
                                    <td className="px-4 py-2 whitespace-nowrap align-top">
                                        <div className="flex items-center">
                                            <input type="checkbox" id={`hasStarted-${person.id}`} checked={person.hasStarted} onChange={(e) => handleSalaryChange(person.id, 'hasStarted', e.target.checked)} className="h-4 w-4 text-indigo-600 border-slate-300 rounded focus:ring-indigo-500" />
                                            <label htmlFor={`hasStarted-${person.id}`} className="ml-2 text-sm text-slate-700 dark:text-slate-300">Started</label>
                                        </div>
                                        {!person.hasStarted && (
                                            <div className="flex space-x-2 mt-1">
                                                <select value={person.startDate?.month || 1} onChange={e => handleSalaryChange(person.id, 'startDate', { month: Number(e.target.value) })} className="w-full p-1 text-sm bg-slate-100 dark:bg-slate-700 rounded-md border-slate-300 dark:border-slate-600">
                                                    {months.map(m => <option key={m} value={m}>{m}</option>)}
                                                </select>
                                                <select value={person.startDate?.year || 2026} onChange={e => handleSalaryChange(person.id, 'startDate', { year: Number(e.target.value) })} className="w-full p-1 text-sm bg-slate-100 dark:bg-slate-700 rounded-md border-slate-300 dark:border-slate-600">
                                                    {years.map(y => <option key={y} value={y}>{y}</option>)}
                                                </select>
                                            </div>
                                        )}
                                    </td>
                                    <td className="px-4 py-2 whitespace-nowrap text-right align-top">
                                        <button onClick={() => handleRemoveRole(person.id)} className="text-slate-400 hover:text-red-500">
                                            <TrashIcon className="w-5 h-5" />
                                        </button>
                                    </td>
                                </tr>
                            )
                        })}
                    </tbody>
                </table>
            </div>
            <div className="mt-2">
                <button onClick={() => handleAddRole(type)} className="inline-flex items-center px-3 py-1.5 text-sm font-medium text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-900/50 rounded-md">
                    <PlusCircleIcon className="w-5 h-5 mr-2" />
                    Add Role
                </button>
            </div>
        </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex justify-center items-center p-4">
      <div className="bg-white dark:bg-slate-800 rounded-lg shadow-xl w-full max-w-4xl max-h-[90vh] flex flex-col">
        <div className="p-6 border-b border-slate-200 dark:border-slate-700">
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">Edit Detailed Salaries</h2>
        </div>
        <div className="p-6 space-y-6 overflow-y-auto">
            {renderSalaryTable('Tech Team', salaries.filter(s => s.type === 'engineer'), 'engineer')}
            {renderSalaryTable('Overhead', salaries.filter(s => s.type === 'overhead'), 'overhead')}
        </div>
        <div className="p-4 bg-slate-50 dark:bg-slate-900/50 border-t border-slate-200 dark:border-slate-700 flex justify-end space-x-3">
          <button onClick={onClose} className="px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-md hover:bg-slate-50 dark:hover:bg-slate-600">
            Cancel
          </button>
          <button onClick={handleSave} className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 rounded-md hover:bg-indigo-700">
            Save Changes
          </button>
        </div>
      </div>
    </div>
  );
};

export default SalaryModal;