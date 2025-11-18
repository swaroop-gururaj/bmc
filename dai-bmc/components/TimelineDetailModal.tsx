
import * as React from 'react';
import { CustomerEngagement } from '../types';

interface TimelineDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  date: { month: number; year: number } | null;
  engagements: CustomerEngagement[];
  formatCurrency: (value: number) => string;
  startYear: number;
  numYears: number;
}

const TimelineDetailModal: React.FC<TimelineDetailModalProps> = ({ isOpen, onClose, date, engagements, formatCurrency, startYear, numYears }) => {
  if (!isOpen || !date) return null;

  const relevantActivities = React.useMemo(() => {
    if (!date) return { nominations: [], realizations: [] };
    
    const activities: { type: string; customer: string; amount: number; category: 'nomination' | 'realization' }[] = [];
    const totalMonths = numYears * 12;

    const dateToMonthIndex = (d: { month: number, year: number }) => {
        if (d.year < startYear || d.year >= startYear + numYears) return -1;
        return (d.year - startYear) * 12 + d.month;
    };
    
    const targetMonthIndex = dateToMonthIndex(date);

    engagements.forEach(eng => {
        const subscriptionTotal = eng.platformSubscription + eng.appSubscription;

        // POC Nomination
        const pocIndex = dateToMonthIndex(eng.pocDate);
        if (pocIndex === targetMonthIndex) {
            activities.push({ type: 'POC Nomination', customer: eng.customerName, amount: eng.pocRevenue, category: 'nomination' });
        }

        // POC Realization
        const realizationPocIndex = pocIndex > 0 ? pocIndex + 4 : -1;
        if (realizationPocIndex === targetMonthIndex) {
            activities.push({ type: 'POC Realization', customer: eng.customerName, amount: eng.pocRevenue, category: 'realization' });
        }

        // ARR Realization
        const subStartIndex = dateToMonthIndex(eng.subscriptionStartDate);
        if (subStartIndex === targetMonthIndex) {
            activities.push({ type: 'Subscription Realization', customer: eng.customerName, amount: subscriptionTotal, category: 'realization' });
        }

        // ARR Nomination (Year 1)
        const nominationArrIndex1 = subStartIndex > 0 ? subStartIndex + 12 : -1;
        if (nominationArrIndex1 === targetMonthIndex) {
            activities.push({ type: 'Subscription Nomination (Y+1)', customer: eng.customerName, amount: subscriptionTotal, category: 'nomination' });
        }

        // ARR Nomination (Year 2, if 2028)
        const nominationArrIndex2 = subStartIndex > 0 ? subStartIndex + 24 : -1;
        if (nominationArrIndex2 <= totalMonths && nominationArrIndex2 > 0) {
            const yearForSecondNomination = startYear + Math.floor((nominationArrIndex2 - 1) / 12);
            if (yearForSecondNomination === 2028 && nominationArrIndex2 === targetMonthIndex) {
                activities.push({ type: 'Subscription Nomination (Y+2)', customer: eng.customerName, amount: subscriptionTotal, category: 'nomination' });
            }
        }
    });
    
    const nominations = activities.filter(a => a.category === 'nomination');
    const realizations = activities.filter(a => a.category === 'realization');

    return { nominations, realizations };
  }, [date, engagements, startYear, numYears]);

  const totalNomination = relevantActivities.nominations.reduce((sum, item) => sum + item.amount, 0);
  const totalRealization = relevantActivities.realizations.reduce((sum, item) => sum + item.amount, 0);

  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const title = `${months[date.month - 1]} ${date.year} Activity`;

  const renderActivityList = (title: string, activities: typeof relevantActivities.nominations, total: number) => (
      <div>
          <div className="flex justify-between items-baseline mb-2 pb-1 border-b border-slate-200 dark:border-slate-700">
            <h4 className="text-md font-semibold text-slate-700 dark:text-slate-300">{title}</h4>
            <span className="text-md font-bold text-slate-800 dark:text-slate-200">{formatCurrency(total)}</span>
          </div>
          {activities.length > 0 ? (
            <ul className="space-y-2">
              {activities.map((item, index) => (
                <li key={index} className="flex justify-between items-center text-sm">
                  <div>
                      <p className="text-slate-800 dark:text-slate-200">{item.customer}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{item.type}</p>
                  </div>
                  <span className="font-medium text-slate-600 dark:text-slate-300">{formatCurrency(item.amount)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-slate-500 dark:text-slate-400">No {title.toLowerCase()} this month.</p>
          )}
      </div>
  );

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex justify-center items-center p-4">
      <div className="bg-white dark:bg-slate-800 rounded-lg shadow-xl w-full max-w-lg max-h-[90vh] flex flex-col">
        <div className="p-6 border-b border-slate-200 dark:border-slate-700">
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">{title}</h2>
        </div>
        <div className="p-6 space-y-6 overflow-y-auto">
            {renderActivityList('Nominations', relevantActivities.nominations, totalNomination)}
            {renderActivityList('Realizations', relevantActivities.realizations, totalRealization)}
        </div>
        <div className="p-4 bg-slate-50 dark:bg-slate-900/50 border-t border-slate-200 dark:border-slate-700 flex justify-end">
          <button onClick={onClose} className="px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-md hover:bg-slate-50 dark:hover:bg-slate-600">
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

export default TimelineDetailModal;