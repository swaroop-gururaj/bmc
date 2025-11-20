



import * as React from 'react';
import { ProjectionDataPoint, KpiData } from '../types';
import ProjectionChart from './ProjectionChart';
import KpiCard from './KpiCard';
import { BanknotesIcon, PresentationChartLineIcon, CurrencyDollarIcon, FireIcon, CheckBadgeIcon, FunnelIcon, MagnifyingGlassIcon, LeafIcon, ClipboardDocumentCheckIcon } from './icons';


interface DashboardProps {
    projectionData: ProjectionDataPoint[];
    kpiData: KpiData;
    formatCurrency: (value: number) => string;
    onKpiClick: (kpiId: string) => void;
    startYear: number;
}

const Dashboard: React.FC<DashboardProps> = ({ projectionData, kpiData, formatCurrency, onKpiClick, startYear }) => {
    return (
        <div className="space-y-8 print:block">
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 sm:gap-6">
                {/* Row 1: Sales Funnel & Deal Value */}
                <KpiCard
                    title="Target Account List"
                    value={kpiData.targetAccountList}
                    icon={<ClipboardDocumentCheckIcon className="h-6 w-6 text-purple-500" />}
                    tooltip="Total number of identified target and qualified accounts."
                    onClick={() => onKpiClick('targetAccountList')}
                />
                <KpiCard
                    title="Qualified Opportunities"
                    value={kpiData.qualifiedOpportunities}
                    icon={<FunnelIcon className="h-6 w-6 text-purple-500" />}
                    tooltip="Number of opportunities that have been qualified."
                    onClick={() => onKpiClick('qualifiedOpportunities')}
                />
                <KpiCard
                    title="POCs/Pilots Engaged"
                    value={kpiData.pocPilotsEngaged}
                    icon={<MagnifyingGlassIcon className="h-6 w-6 text-blue-500" />}
                    tooltip="Number of active Proof of Concepts or Pilots in an 'Engaged' state."
                    onClick={() => onKpiClick('pocPilotsEngaged')}
                />
                 <KpiCard
                    title="Logos Acquired"
                    value={kpiData.logosAcquired}
                    icon={<CheckBadgeIcon className="h-6 w-6 text-blue-500" />}
                    tooltip="Number of companies in an 'Acquired' state."
                    onClick={() => onKpiClick('logosAcquired')}
                />
                <KpiCard
                    title="ACV"
                    value={kpiData.acv}
                    icon={<CurrencyDollarIcon className="h-6 w-6 text-green-500" />}
                    tooltip="Average Annual Contract Value per customer for Engaged or Acquired accounts."
                    formatCurrency={formatCurrency}
                    onClick={() => onKpiClick('acv')}
                />

                {/* Row 2: Financial Health */}
                 <KpiCard
                    title="ARR - Platform"
                    value={kpiData.arrPlatform}
                    icon={<LeafIcon className="h-6 w-6 text-green-500" />}
                    tooltip="Annual Recurring Revenue from platform subscriptions by start year."
                    formatCurrency={formatCurrency}
                    onClick={() => onKpiClick('arrPlatform')}
                />
                <KpiCard
                    title="ARR - Apps"
                    value={kpiData.arrApps}
                    icon={<LeafIcon className="h-6 w-6 text-green-500" />}
                    tooltip="Annual Recurring Revenue from app marketplace by start year."
                    formatCurrency={formatCurrency}
                    onClick={() => onKpiClick('arrApps')}
                />
                <KpiCard
                    title="Gross Revenue"
                    value={kpiData.grossRevenue}
                    icon={<BanknotesIcon className="h-6 w-6 text-green-500" />}
                    tooltip="Total realized revenue per year (POC + Subscriptions)."
                    formatCurrency={formatCurrency}
                    onClick={() => onKpiClick('grossRevenue')}
                />
                <KpiCard
                    title="Annual Burn"
                    value={kpiData.annualBurn}
                    icon={<FireIcon className="h-6 w-6 text-orange-500" />}
                    tooltip="Total annual running costs (Salaries + operational costs)."
                    formatCurrency={formatCurrency}
                    onClick={() => onKpiClick('annualBurn')}
                />
                <KpiCard
                    title="Net Positive"
                    value={kpiData.breakEvenMonth ? `${kpiData.breakEvenMonth} ${kpiData.breakEvenMonth === 1 ? 'month' : 'months'}` : 'Never'}
                    icon={<CheckBadgeIcon className="h-6 w-6 text-teal-500" />}
                    tooltip="The month the business becomes profitable (cumulative net is positive)."
                />
            </div>

            <div className="bg-white dark:bg-slate-800 p-4 sm:p-6 rounded-xl shadow-lg">
                <h3 className="text-lg font-semibold mb-4 text-slate-900 dark:text-white">Financial Projections</h3>
                {projectionData && projectionData.length > 0 ? (
                    <ProjectionChart data={projectionData} formatCurrency={formatCurrency} startYear={startYear} />
                ) : (
                    <div className="h-96 flex items-center justify-center text-slate-500 dark:text-slate-400">
                        <p>No projection data available. Please add customer engagements or adjust parameters.</p>
                    </div>
                )}
            </div>
        </div>
    );
}

export default Dashboard;