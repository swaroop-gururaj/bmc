
import * as React from 'react';
import { CustomerEngagement } from '../types';
import { PlusCircleIcon, TrashIcon } from './icons';

interface EngagementListModalProps {
  isOpen: boolean;
  onClose: () => void;
  engagements: CustomerEngagement[];
  onEdit: (engagementId: string) => void;
  onDelete: (engagementId: string) => void;
  formatCurrency: (value: number, options?: Intl.NumberFormatOptions) => string;
  onAddCustomer: () => void;
}

const EngagementListModal: React.FC<EngagementListModalProps> = ({ isOpen, onClose, engagements, onEdit, onDelete, formatCurrency, onAddCustomer }) => {
  if (!isOpen) return null;

  const calculateTcv = (eng: CustomerEngagement) => {
    return eng.pocRevenue + eng.platformSubscription + eng.appSubscription;
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex justify-center items-center p-4">
      <div className="bg-white dark:bg-slate-800 rounded-lg shadow-xl w-full max-w-2xl max-h-[90vh] flex flex-col">
        <div className="p-6 border-b border-slate-200 dark:border-slate-700 flex justify-between items-center">
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">All Engagements</h2>
           <div className="flex items-center">
            <button onClick={onAddCustomer} className="inline-flex items-center px-4 py-2 mr-2 text-sm font-medium text-white bg-indigo-600 rounded-md hover:bg-indigo-700">
                <PlusCircleIcon className="w-5 h-5 mr-2" />
                Add Engagement
            </button>
            <button onClick={onClose} className="px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-md hover:bg-slate-50 dark:hover:bg-slate-600">
                Close
            </button>
           </div>
        </div>
        <div className="p-2 sm:p-4 overflow-y-auto">
          {engagements.length === 0 ? (
            <p className="text-center text-slate-500 dark:text-slate-400 py-8">No customer engagements have been added yet.</p>
          ) : (
            <ul className="divide-y divide-slate-200 dark:divide-slate-700">
              {engagements.map(eng => (
                <li key={eng.id} className="flex justify-between items-center rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700/50">
                  <button
                    onClick={() => onEdit(eng.id)}
                    className="flex-grow text-left p-4"
                    aria-label={`Edit ${eng.customerName}`}
                  >
                    <div className="flex justify-between items-center">
                      <div>
                        <p className="font-semibold text-indigo-600 dark:text-indigo-400">{eng.customerName}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">{eng.industry} - <span className="font-medium">{eng.category}</span></p>
                      </div>
                      <p className="text-lg font-bold text-slate-800 dark:text-slate-200">{formatCurrency(calculateTcv(eng))}</p>
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 mt-2 grid grid-cols-3 gap-2">
                      <span>Engaged: {eng.engagementDate.month}/{eng.engagementDate.year}</span>
                      <span>POC: {eng.pocDate.month}/{eng.pocDate.year}</span>
                      <span>Sub Start: {eng.subscriptionStartDate.month}/{eng.subscriptionStartDate.year}</span>
                    </div>
                  </button>
                  <button 
                    onClick={() => onDelete(eng.id)} 
                    className="p-2 mr-4 text-slate-400 hover:text-red-500 rounded-full"
                    aria-label={`Delete ${eng.customerName}`}
                  >
                    <TrashIcon className="w-5 h-5" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
};

export default EngagementListModal;