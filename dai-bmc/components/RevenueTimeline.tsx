
import * as React from 'react';
import { CustomerEngagement } from '../types';

interface RevenueTimelineProps {
  engagements: CustomerEngagement[];
  onCellClick: (date: { month: number; year: number }) => void;
  formatCurrency: (value: number, options?: Intl.NumberFormatOptions) => string;
  startYear: number;
  numYears: number;
}

const RevenueTimeline: React.FC<RevenueTimelineProps> = ({ engagements, onCellClick, formatCurrency, startYear, numYears }) => {
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const years = Array.from({ length: numYears }, (_, i) => startYear + i);

  const monthlyData = React.useMemo(() => {
    const totalMonths = numYears * 12;
    const nominations = Array(totalMonths + 1).fill(0);
    const realizations = Array(totalMonths + 1).fill(0);
    
    const dateToMonthIndex = (date: { month: number, year: number }) => {
        if (date.year < startYear || date.year >= startYear + numYears) return -1;
        return (date.year - startYear) * 12 + date.month;
    };

    engagements.forEach(eng => {
        // --- POC Revenue ---
        const pocIndex = dateToMonthIndex(eng.pocDate);
        if (pocIndex > 0) {
            // Nomination: In POC start month
            nominations[pocIndex] += eng.pocRevenue;
            
            // Realization: 4 months post POC start
            const realizationPocIndex = pocIndex + 4;
            if (realizationPocIndex <= totalMonths) {
                realizations[realizationPocIndex] += eng.pocRevenue;
            }
        }

        // --- Subscription Revenue (ARR) ---
        const subStartIndex = dateToMonthIndex(eng.subscriptionStartDate);
        if (subStartIndex > 0) {
            const subscriptionTotal = eng.platformSubscription + eng.appSubscription;
            
            // Realization: On subscription start date
            realizations[subStartIndex] += subscriptionTotal;
    
            // Nomination: 1 year from subscription start
            const nominationArrIndex1 = subStartIndex + 12;
            if (nominationArrIndex1 <= totalMonths) {
                nominations[nominationArrIndex1] += subscriptionTotal;
            }
            
            // Nomination: 2 years from start, IF the year is 2028
            const nominationArrIndex2 = subStartIndex + 24;
            if (nominationArrIndex2 <= totalMonths) {
                const yearForSecondNomination = startYear + Math.floor((nominationArrIndex2 - 1) / 12);
                if (yearForSecondNomination === 2028) {
                    nominations[nominationArrIndex2] += subscriptionTotal;
                }
            }
        }
    });

    return { nominations, realizations };
  }, [engagements, startYear, numYears]);

  const getMonthIndex = (year: number, month: number) => {
      return (year - startYear) * 12 + month + 1;
  }

  return (
    <div className="overflow-x-auto bg-slate-50 dark:bg-slate-900/50 p-3 rounded-lg border border-slate-200 dark:border-slate-700">
      <table className="w-full border-collapse text-sm text-center">
        <thead>
          <tr className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            <th className="p-1.5 sticky left-0 bg-slate-50 dark:bg-slate-900/50">Year</th>
            <th className="p-1.5 min-w-[70px]">Annual Total</th>
            {months.map(m => <th key={m} className="p-1.5 min-w-[50px]">{m}</th>)}
          </tr>
        </thead>
        <tbody>
          {years.map(year => {
            const yearStartIndex = (year - startYear) * 12 + 1;
            const yearEndIndex = yearStartIndex + 11;
            const annualNomination = monthlyData.nominations.slice(yearStartIndex, yearEndIndex + 1).reduce((a, b) => a + b, 0);
            const annualRealization = monthlyData.realizations.slice(yearStartIndex, yearEndIndex + 1).reduce((a, b) => a + b, 0);

            return (
              <tr key={year} className="border-t border-slate-200 dark:border-slate-700">
                <td className="font-bold p-2 sticky left-0 bg-slate-50 dark:bg-slate-900/50 text-slate-700 dark:text-slate-300">{year}</td>
                <td className="p-1.5 border-l border-r border-slate-200 dark:border-slate-700 font-bold">
                    <div className="flex flex-col items-center justify-center h-full">
                        <span className="text-xs text-slate-400 dark:text-slate-500" title="Annual Nomination">
                            {annualNomination > 0 ? formatCurrency(annualNomination) : '-'}
                        </span>
                        <span className="text-green-600 dark:text-green-400" title="Annual Realization">
                            {annualRealization > 0 ? formatCurrency(annualRealization) : '-'}
                        </span>
                    </div>
                </td>
                {months.map((_, monthIndex) => {
                  const globalMonthIndex = getMonthIndex(year, monthIndex);
                  const nomination = monthlyData.nominations[globalMonthIndex];
                  const realization = monthlyData.realizations[globalMonthIndex];

                  return (
                    <td
                      key={monthIndex}
                      className="p-1.5 border-l border-slate-200 dark:border-slate-700 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 cursor-pointer"
                      onClick={() => onCellClick({ month: monthIndex + 1, year })}
                    >
                      <div className="flex flex-col items-center justify-center h-full">
                        <span className="text-xs text-slate-400 dark:text-slate-500" title="Nomination">
                          {nomination > 0 ? formatCurrency(nomination) : '-'}
                        </span>
                        <span className="font-semibold text-green-600 dark:text-green-400" title="Realization">
                          {realization > 0 ? formatCurrency(realization) : '-'}
                        </span>
                      </div>
                    </td>
                  );
                })}
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  );
};

export default RevenueTimeline;