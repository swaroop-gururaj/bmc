
export interface SalaryDetail {
  id: string;
  role: string;
  salary: number;
  type: 'engineer' | 'overhead';
  hasStarted: boolean;
  startDate: { month: number; year: number } | null;
}

export interface CustomerEngagement {
  id:string;
  customerName: string;
  industry: string;
  category: 'Target' | 'Qualified' | 'Engaged' | 'Acquired';
  engagementDate: { month: number; year: number };
  pocDate: { month: number; year: number };
  pocRevenue: number;
  appsDeployed: number;
  subscriptionStartDate: { month: number; year: number };
  platformSubscription: number;
  appSubscription: number;
}

export interface FinancialParams {
  // Costs
  annualInfraCost: number;
  annualTravelBudget: number;
  annualProductDesignCost: number;
  annualLegalCost: number;
  annualAdminCost: number;
  detailedSalaries: SalaryDetail[];

  // Projections
  projectionMonths: number;
}

export interface ProjectionDataPoint {
  month: number;
  totalMonthlyRevenue: number;
  totalMonthlyCosts: number;

  netCashFlow: number;
  cumulativeRevenue: number;
  cumulativeCosts: number;
  cumulativeNet: number;
  totalCustomers: number;
}

export interface YearlyValues {
  '2026': number;
  '2027': number;
  '2028': number;
}

export interface KpiData {
    // New pipeline KPIs
    targetAccountList: number;
    qualifiedOpportunities: number;
    pocPilotsEngaged: number;
    logosAcquired: number;

    // Existing KPIs to be modified/kept
    acv: number;
    finalCustomers: number;
    breakEvenMonth?: number;
    netPosition: number;

    // Yearly KPIs
    arrPlatform: YearlyValues;
    arrApps: YearlyValues;
    grossRevenue: YearlyValues;
    annualBurn: YearlyValues;
}

export interface EditableSection {
  id: string;
  title: string;
  content: string;
}

export interface BusinessPlanState {
  status: string;
  focus: string;
  coreInnovation: string;
  sections: EditableSection[];
}

export interface WorkspaceModelData {
  params: FinancialParams;
  customerEngagements: CustomerEngagement[];
  businessPlanData: BusinessPlanState;
  currency: 'USD' | 'INR';
  conversionRate: number;
}

export type ScenarioVisibility = 'private' | 'custom' | 'all';

export interface ScenarioShareSettings {
  visibility: ScenarioVisibility;
  sharedWith: string[];
}

export interface ScenarioRecord {
  id: string;
  title: string;
  description: string;
  savedByEmail: string;
  savedByName?: string | null;
  savedAt: number;
  updatedAt: number;
  data: WorkspaceModelData;
  shareSettings: ScenarioShareSettings;
}

export interface ScenarioFavoriteEntry {
  scenarioId: string;
  alias: string;
  createdAt: number;
}