
import * as React from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { ProjectionDataPoint } from '../types';

interface ProjectionChartProps {
  data: ProjectionDataPoint[];
  formatCurrency: (value: number) => string;
  startYear: number;
}

// Custom hook to check for media queries
const useMediaQuery = (query: string) => {
  const [matches, setMatches] = React.useState(window.matchMedia(query).matches);

  React.useEffect(() => {
    const media = window.matchMedia(query);
    if (media.matches !== matches) {
      setMatches(media.matches);
    }
    const listener = () => {
      setMatches(media.matches);
    };
    media.addEventListener('change', listener);
    return () => media.removeEventListener('change', listener);
  }, [matches, query]);

  return matches;
};

const CustomTooltip = ({ active, payload, label, formatCurrency, startYear }: any) => {
    if (active && payload && payload.length) {
        const month = label;
        const year = startYear + Math.floor((month - 1) / 12);
        const quarter = Math.floor(((month - 1) % 12) / 3) + 1;

        return (
            <div className="bg-white dark:bg-slate-700 p-4 rounded-lg shadow-lg border border-slate-200 dark:border-slate-600">
                <p className="font-bold text-slate-800 dark:text-slate-100">{`Q${quarter} ${year} (Month: ${label})`}</p>
                {payload.map((pld: any) => (
                    <p key={pld.dataKey} style={{ color: pld.color }} className="text-sm">
                        {`${pld.name}: ${formatCurrency(pld.value)}`}
                    </p>
                ))}
            </div>
        );
    }
    return null;
};


const CustomizedAxisTick = (props: any) => {
    const { x, y, payload, startYear, isSmallScreen } = props;
    const month = payload.value;
    const year = startYear + Math.floor((month - 1) / 12);
    const quarter = Math.floor(((month - 1) % 12) / 3) + 1;

    if (isSmallScreen) {
        // On small screens, only show the year at the start of the year (Q1)
        return quarter === 1 ? (
            <g transform={`translate(${x},${y})`}>
                <text x={0} y={0} dy={16} textAnchor="middle" fill="rgb(100 116 139)" fontSize={10}>
                    {year}
                </text>
            </g>
        ) : null;
    }

    // On large screens, show Quarter and Year (year below quarter)
    return (
        <g transform={`translate(${x},${y})`}>
            <text x={0} y={0} dy={12} textAnchor="middle" fill="rgb(100 116 139)" fontSize={12}>
                {`Q${quarter}`}
            </text>
            {quarter === 1 && (
                <text x={0} y={0} dy={26} textAnchor="middle" fill="rgb(71 85 105)" fontWeight="bold" fontSize={12}>
                    {year}
                </text>
            )}
        </g>
    );
};

const ProjectionChart: React.FC<ProjectionChartProps> = ({ data, formatCurrency, startYear }) => {
  const isSmallScreen = useMediaQuery('(max-width: 768px)');
  
  // Debug: Check if recharts components are available
  React.useEffect(() => {
    console.log('ProjectionChart - Data length:', data?.length);
    console.log('ProjectionChart - First data point:', data?.[0]);
    console.log('ProjectionChart - LineChart available:', typeof LineChart);
    console.log('ProjectionChart - ResponsiveContainer available:', typeof ResponsiveContainer);
    console.log('ProjectionChart - Full recharts import:', { LineChart, ResponsiveContainer, XAxis, YAxis });
  }, [data]);
    
  const currencyFormatter = (value: number) => {
    return formatCurrency(value);
  };
    
  const tickFontSize = isSmallScreen ? 10 : 12;
  const legendFontSize = isSmallScreen ? '12px' : '14px';
  // Show every 3rd month on x-axis (start of each quarter)
  const axisInterval = 2; 

  if (!data || data.length === 0) {
    return (
      <div className="w-full h-full flex items-center justify-center text-slate-500 dark:text-slate-400">
        <p>No data to display</p>
      </div>
    );
  }

  // Check if recharts components are available
  if (!LineChart || !ResponsiveContainer || !XAxis || !YAxis) {
    return (
      <div className="w-full h-full flex items-center justify-center text-red-500 dark:text-red-400">
        <p>Chart library not loaded. LineChart: {typeof LineChart}, ResponsiveContainer: {typeof ResponsiveContainer}</p>
      </div>
    );
  }

  try {
    return (
      <div style={{ width: '100%', height: 384 }}>
        <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 5, right: 20, left: 20, bottom: 25 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="rgba(128, 128, 128, 0.2)" />
        <XAxis 
            dataKey="month" 
            interval={axisInterval}
            tickLine={{ stroke: 'rgb(226 232 240)' }}
            axisLine={{ stroke: 'rgb(226 232 240)' }}
            tick={<CustomizedAxisTick startYear={startYear} isSmallScreen={isSmallScreen} />}
            height={40}
        />
        <YAxis 
            tickFormatter={currencyFormatter} 
            tick={{ fill: 'rgb(100 116 139)', fontSize: tickFontSize }} 
            axisLine={{ stroke: 'rgb(226 232 240)' }}
            tickLine={{ stroke: 'rgb(226 232 240)' }}
        />
        <Tooltip content={<CustomTooltip formatCurrency={formatCurrency} startYear={startYear} />} />
        <Legend wrapperStyle={{fontSize: legendFontSize}} />
        <Line type="monotone" dataKey="cumulativeRevenue" name="Cumulative Revenue" stroke="#10b981" strokeWidth={2} dot={false} />
        <Line type="monotone" dataKey="cumulativeCosts" name="Cumulative Costs" stroke="#f97316" strokeWidth={2} dot={false} />
        <Line type="monotone" dataKey="cumulativeNet" name="Net Position" stroke="#3b82f6" strokeWidth={2} dot={false} />
      </LineChart>
    </ResponsiveContainer>
      </div>
    );
  } catch (error) {
    console.error('Error rendering ProjectionChart:', error);
    return (
      <div className="w-full h-full flex items-center justify-center text-red-500 dark:text-red-400">
        <p>Error rendering chart: {error instanceof Error ? error.message : 'Unknown error'}</p>
      </div>
    );
  }
};

export default ProjectionChart;