

import * as React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Cell } from 'recharts';
import { FinancialParams } from '../types';

interface BurnChartProps {
  params: FinancialParams;
  formatCurrency: (value: number) => string;
  startYear: number;
}

const ANNUAL_SALARY_INCREASE_RATE = 1.15; // 15% increase

const BurnChart: React.FC<BurnChartProps> = ({ params, formatCurrency, startYear }) => {
  const years = [startYear, startYear + 1, startYear + 2];

  const data = years.map(year => {
    let annualSalaryCost = 0;
    
    params.detailedSalaries.forEach(s => {
      const hireYear = s.hasStarted ? startYear : s.startDate!.year;
      const hireMonth = s.hasStarted ? 1 : s.startDate!.month;

      if (year >= hireYear) {
        const yearsWorked = year - hireYear;
        const adjustedBaseSalary = s.salary * Math.pow(ANNUAL_SALARY_INCREASE_RATE, yearsWorked);

        if (year > hireYear) {
          // Full year at adjusted salary
          annualSalaryCost += adjustedBaseSalary;
        } else { // year === hireYear
          // Prorated for the first year
          const monthsWorked = 12 - hireMonth + 1;
          annualSalaryCost += (adjustedBaseSalary / 12) * monthsWorked;
        }
      }
    });

    return {
      name: year,
      Salaries: annualSalaryCost,
      'Product Design': params.annualProductDesignCost,
      Legal: params.annualLegalCost,
      Admin: params.annualAdminCost,
      Infrastructure: params.annualInfraCost,
      Travel: params.annualTravelBudget,
    };
  });
  
  const colors = ["#8884d8", "#82ca9d", "#ffc658", "#ff8042", "#0088FE", "#00C49F"];

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      const total = payload.reduce((sum: number, entry: any) => sum + entry.value, 0);
      return (
        <div className="bg-white dark:bg-slate-700 p-4 rounded-lg shadow-lg border border-slate-200 dark:border-slate-600">
          <p className="font-bold text-slate-800 dark:text-slate-100">{`Year: ${label}`}</p>
          {payload.map((pld: any, index: number) => (
            <p key={pld.dataKey} style={{ color: colors[index % colors.length] }} className="text-sm">
              {`${pld.name}: ${formatCurrency(pld.value)}`}
            </p>
          ))}
          <p className="font-bold text-slate-800 dark:text-slate-100 mt-2 pt-2 border-t border-slate-200 dark:border-slate-600">
            {`Total: ${formatCurrency(total)}`}
          </p>
        </div>
      );
    }
    return null;
  };

  return (
    <div style={{ width: '100%', height: 400, position: 'relative', display: 'block' }}>
      <ResponsiveContainer width="100%" height={400}>
        <BarChart
          data={data}
          margin={{
            top: 20,
            right: 30,
            left: 20,
            bottom: 5,
          }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(128, 128, 128, 0.2)" />
          <XAxis dataKey="name" tick={{ fill: 'rgb(100 116 139)', fontSize: 12 }} />
          <YAxis tickFormatter={(value) => formatCurrency(Number(value))} tick={{ fill: 'rgb(100 116 139)', fontSize: 12 }} />
          <Tooltip content={<CustomTooltip />} />
          <Legend wrapperStyle={{fontSize: "14px"}}/>
          <Bar dataKey="Salaries" stackId="a" fill={colors[0]} />
          <Bar dataKey="Infrastructure" stackId="a" fill={colors[1]} />
          <Bar dataKey="Travel" stackId="a" fill={colors[2]} />
          <Bar dataKey="Product Design" stackId="a" fill={colors[3]} />
          <Bar dataKey="Legal" stackId="a" fill={colors[4]} />
          <Bar dataKey="Admin" stackId="a" fill={colors[5]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
};

export default BurnChart;