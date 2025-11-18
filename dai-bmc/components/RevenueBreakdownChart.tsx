
import * as React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Cell } from 'recharts';
import { CustomerEngagement } from '../types';

interface RevenueBreakdownChartProps {
  engagements: CustomerEngagement[];
  startYear: number;
  formatCurrency: (value: number) => string;
}

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8', '#82ca9d'];

const CustomTooltip = ({ active, payload, label, formatCurrency }: any) => {
    if (active && payload && payload.length) {
      const total = payload.reduce((sum: number, entry: any) => sum + entry.value, 0);
      return (
        <div className="bg-white dark:bg-slate-700 p-4 rounded-lg shadow-lg border border-slate-200 dark:border-slate-600">
          <p className="font-bold text-slate-800 dark:text-slate-100">{`Year: ${label}`}</p>
          {payload.slice().reverse().map((pld: any) => ( // Reverse to show top of stack first
            <p key={pld.dataKey} style={{ color: pld.fill }} className="text-sm">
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

const RevenueBreakdownChart: React.FC<RevenueBreakdownChartProps> = ({ engagements, startYear, formatCurrency }) => {
  // FIX: Hoist customerNames to be calculated once and explicitly type to fix index error.
  const customerNames = React.useMemo<string[]>(() => [...new Set(engagements.map(e => e.customerName))], [engagements]);

  const chartData = React.useMemo(() => {
    const years = [startYear, startYear + 1, startYear + 2];
    
    const data = years.map(year => {
      const yearData: { name: number; [key: string]: number } = { name: year };
      
      customerNames.forEach(name => {
        yearData[name] = 0;
      });

      engagements.forEach(eng => {
        let yearlyRevenue = 0;
        
        // Check for POC revenue realized in this year
        const pocDateObj = new Date(eng.pocDate.year, eng.pocDate.month - 1);
        pocDateObj.setMonth(pocDateObj.getMonth() + 4);
        const pocRealizationYear = pocDateObj.getFullYear();
        if (pocRealizationYear === year) {
            yearlyRevenue += eng.pocRevenue;
        }

        // Check for subscription revenue for this year
        if (eng.subscriptionStartDate.year <= year) {
          yearlyRevenue += eng.platformSubscription + eng.appSubscription;
        }

        if (yearData[eng.customerName] !== undefined) {
          yearData[eng.customerName] += yearlyRevenue;
        }
      });
      
      return yearData;
    });

    return data;
  }, [engagements, startYear, customerNames]);

  return (
    <div style={{ width: '100%', height: 400, position: 'relative', display: 'block' }}>
      <ResponsiveContainer width="100%" height={400}>
        <BarChart
          data={chartData}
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
          <Tooltip content={<CustomTooltip formatCurrency={formatCurrency} />} />
          <Legend wrapperStyle={{fontSize: "12px", paddingTop: "10px"}}/>
          {customerNames.map((name, index) => (
            <Bar key={name} dataKey={name} stackId="a" fill={COLORS[index % COLORS.length]} />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
};

export default RevenueBreakdownChart;
