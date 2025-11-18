
import * as React from 'react';
import { FinancialParams, ProjectionDataPoint, BusinessPlanState, SalaryDetail, KpiData, CustomerEngagement, YearlyValues } from './types';
import ControlsPanel from './components/ControlsPanel';
import Dashboard from './components/Dashboard';
import Header from './components/Header';
import BusinessPlanCanvas from './components/BusinessPlanCanvas';
import SalaryModal from './components/SalaryModal';
import { BanknotesIcon, ClipboardDocumentListIcon, ChevronLeftIcon, RectangleSplitIcon } from './components/icons';
import { v4 as uuidv4 } from 'uuid';
import EngagementModal from './components/EngagementModal';
import ConfirmationModal from './components/ConfirmationModal';
import EngagementListModal from './components/EngagementListModal';
import TimelineDetailModal from './components/TimelineDetailModal';
import KpiDetailModal from './components/KpiDetailModal';
import BurnChart from './components/BurnChart';
import RevenueBreakdownChart from './components/RevenueBreakdownChart';
import { useFirebaseSync, createNewWorkspace, getShareableLink } from './hooks/useFirebaseSync';
import { useAuth } from './hooks/useAuth';
import LoginPage from './components/LoginPage';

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

const PROJECTION_START_YEAR = 2026;
const MIN_PANEL_WIDTH = 350; // Minimum width for the controls panel in px
const DEFAULT_PANEL_WIDTH = 420; // Default width for the controls panel in px
const ANNUAL_SALARY_INCREASE_RATE = 1.15; // 15% increase

const App: React.FC = () => {
  // Authentication
  const { user, loading: authLoading, error: authError, signInWithGoogle, signOut } = useAuth();

  // Load default data
  const [defaultData, setDefaultData] = React.useState<{
    params: FinancialParams | null;
    customerEngagements: CustomerEngagement[] | null;
    businessPlanData: BusinessPlanState | null;
    currency: 'USD' | 'INR';
    conversionRate: number;
  } | null>(null);

  // Initialize Firebase sync with default data (only when authenticated)
  const {
    params,
    customerEngagements,
    businessPlanData,
    currency,
    conversionRate,
    updateData,
    isLoading: isFirebaseLoading,
    error: firebaseError,
    workspaceId,
    isConnected,
  } = useFirebaseSync(user ? defaultData : null);
  
  const [projectionData, setProjectionData] = React.useState<ProjectionDataPoint[]>([]);
  const [activeView, setActiveView] = React.useState('canvas'); // 'modeler' or 'canvas'
  const [editingSectionId, setEditingSectionId] = React.useState<string | null>(null);
  const [isSalaryModalOpen, setSalaryModalOpen] = React.useState(false);
  
  const [engagementModalState, setEngagementModalState] = React.useState<{
    isOpen: boolean;
    selectedDate: { month: number; year: number } | null;
  }>({ isOpen: false, selectedDate: null });
  const [editingEngagement, setEditingEngagement] = React.useState<CustomerEngagement | null>(null);
  const [isEngagementListModalOpen, setEngagementListModalOpen] = React.useState(false);
  const [isClearConfirmOpen, setClearConfirmOpen] = React.useState(false);
  const [isResetConfirmOpen, setResetConfirmOpen] = React.useState(false);
  const [deleteConfirmState, setDeleteConfirmState] = React.useState<{ isOpen: boolean; engagementId: string | null }>({ isOpen: false, engagementId: null });
  const [timelineDetailModalState, setTimelineDetailModalState] = React.useState<{
    isOpen: boolean;
    date: { month: number; year: number } | null;
  }>({ isOpen: false, date: null });

  const [kpiModalState, setKpiModalState] = React.useState<{
    isOpen: boolean;
    title: string;
    content: React.ReactNode | null;
  }>({ isOpen: false, title: '', content: null });

  // Resizable panel state
  const [isPanelCollapsed, setIsPanelCollapsed] = React.useState(false);
  const [panelWidth, setPanelWidth] = React.useState(DEFAULT_PANEL_WIDTH);
  const isResizing = React.useRef(false);

  // Responsive layout check
  const isLargeScreen = useMediaQuery('(min-width: 1024px)');
  const [isSplitViewEnabled, setIsSplitViewEnabled] = React.useState(true);

  // Model Management
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const [isMenuOpen, setMenuOpen] = React.useState(false);

  // --- LOAD DEFAULT DATA FROM application.json ---
  React.useEffect(() => {
    const loadDefaultData = async () => {
      try {
        const response = await fetch('./application.json');
        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }
        const data = await response.json();
        setDefaultData({
          params: data.params,
          customerEngagements: data.customerEngagements,
          businessPlanData: data.businessPlanData,
          currency: data.currency || 'USD',
          conversionRate: data.conversionRate || 89,
        });
      } catch (error) {
        console.error("FATAL: Could not load default application data.", error);
        // Set minimal default data to prevent app from breaking
        setDefaultData({
          params: null,
          customerEngagements: null,
          businessPlanData: null,
          currency: 'USD',
          conversionRate: 89,
        });
      }
    };

    loadDefaultData();
  }, []);
  

  const handleResetToFactory = () => {
    setResetConfirmOpen(true);
    setMenuOpen(false);
  };

  const confirmResetToFactory = () => {
    // Create a new workspace instead of resetting
    createNewWorkspace();
    setResetConfirmOpen(false);
  };

  const handleShareWorkspace = () => {
    const shareableLink = getShareableLink(workspaceId);
    navigator.clipboard.writeText(shareableLink).then(() => {
      alert('Workspace link copied to clipboard! Share this link with your team to collaborate in real-time.');
    }).catch(() => {
      // Fallback for browsers that don't support clipboard API
      prompt('Copy this link to share your workspace:', shareableLink);
    });
    setMenuOpen(false);
  };

  const handleNewWorkspace = () => {
    if (confirm('Create a new workspace? This will load a fresh workspace with default data.')) {
      createNewWorkspace();
    }
    setMenuOpen(false);
  };

  // --- Model Management ---
  const handleExportModel = () => {
    if (!params || !customerEngagements || !businessPlanData) {
        alert('Data is not fully loaded. Cannot export.');
        return;
    }
    const modelData = {
        params,
        customerEngagements,
        businessPlanData,
        currency,
        conversionRate,
    };
    const blob = new Blob([JSON.stringify(modelData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `democritus-ai-model-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setMenuOpen(false);
  };

  const handleImportClick = () => {
      fileInputRef.current?.click();
      setMenuOpen(false);
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      if (!file) return;

      const reader = new FileReader();
      reader.onload = async (e) => {
          try {
              const text = e.target?.result;
              if (typeof text !== 'string') throw new Error("File could not be read");
              const importedData = JSON.parse(text);

              // Basic validation
              if (importedData.params && importedData.customerEngagements && importedData.businessPlanData) {
                  updateData({
                      params: importedData.params,
                      customerEngagements: importedData.customerEngagements,
                      businessPlanData: importedData.businessPlanData,
                      currency: importedData.currency || 'USD',
                      conversionRate: importedData.conversionRate || 89,
                  });
                  alert('Model imported successfully! Changes will sync to Firebase shortly.');
              } else {
                  throw new Error('Invalid model file format.');
              }
          } catch (error) {
              console.error("Failed to import model:", error);
              alert(`Error importing file: ${error instanceof Error ? error.message : 'Unknown error'}`);
          } finally {
             if(event.target) {
                event.target.value = '';
             }
          }
      };
      reader.readAsText(file);
  };


  // --- Resizable Panel Handlers ---
  const handleMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();
    isResizing.current = true;
    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
  };

  const handleMouseMove = (e: MouseEvent) => {
    if (!isResizing.current) return;
    const newWidth = e.clientX;
    if (newWidth > MIN_PANEL_WIDTH) {
      setPanelWidth(newWidth);
    }
  };

  const handleMouseUp = () => {
    isResizing.current = false;
    document.removeEventListener('mousemove', handleMouseMove);
    document.removeEventListener('mouseup', handleMouseUp);
  };


  const handleParamChange = (key: keyof Omit<FinancialParams, 'detailedSalaries' | 'engagements'>, value: number) => {
    if (!params) return;
    updateData({ params: { ...params, [key]: value } });
  };
  
  const handleOpenEngagementModal = (date?: { month: number; year: number }) => {
    setEditingEngagement(null);
    setEngagementModalState({ isOpen: true, selectedDate: date || null });
  };
  
  const handleCloseEngagementModal = () => {
    setEngagementModalState({ isOpen: false, selectedDate: null });
    setEditingEngagement(null);
  };

  const handleOpenTimelineDetailModal = (date: { month: number; year: number }) => {
    setTimelineDetailModalState({ isOpen: true, date });
  };

  const handleCloseTimelineDetailModal = () => {
    setTimelineDetailModalState({ isOpen: false, date: null });
  };
  
  const handleSaveEngagement = (engagement: Omit<CustomerEngagement, 'id'> & { id?: string }) => {
    if (!customerEngagements) return;
    
    let updatedEngagements: CustomerEngagement[];
    if (engagement.id) {
        updatedEngagements = customerEngagements.map(e =>
            e.id === engagement.id ? ({ ...e, ...engagement } as CustomerEngagement) : e
        );
    } else {
        updatedEngagements = [
            ...customerEngagements,
            { ...engagement, id: uuidv4() } as CustomerEngagement
        ];
    }
    
    updateData({ customerEngagements: updatedEngagements });
    handleCloseEngagementModal();
  };

  const handleEditEngagement = (engagementId: string) => {
      const engagement = customerEngagements?.find(e => e.id === engagementId);
      if (engagement) {
        setEditingEngagement(engagement);
        setEngagementListModalOpen(false);
        setEngagementModalState({ isOpen: true, selectedDate: null });
      }
  };

  const handleClearEngagements = () => {
    updateData({ customerEngagements: [] });
    setClearConfirmOpen(false);
  };

  const handleOpenDeleteConfirm = (engagementId: string) => {
    setDeleteConfirmState({ isOpen: true, engagementId });
  };

  const handleCloseDeleteConfirm = () => {
    setDeleteConfirmState({ isOpen: false, engagementId: null });
  };

  const handleDeleteEngagement = () => {
    if (deleteConfirmState.engagementId && customerEngagements) {
      const updatedEngagements = customerEngagements.filter(e => e.id !== deleteConfirmState.engagementId);
      updateData({ customerEngagements: updatedEngagements });
    }
    handleCloseDeleteConfirm();
  };
  
  const handleAddFromList = () => {
    setEngagementListModalOpen(false);
    handleOpenEngagementModal();
  };

  const handleSalariesChange = (salaries: SalaryDetail[]) => {
      if (!params) return;
      updateData({ 
        params: {
          ...params,
          detailedSalaries: salaries,
        }
      });
  };
  
  const handleBusinessPlanChange = (field: keyof Omit<BusinessPlanState, 'sections'>, value: string) => {
    if (!businessPlanData) return;
    updateData({ 
      businessPlanData: { 
        ...businessPlanData, 
        [field]: value 
      } 
    });
  };

  const handleSectionChange = (sectionId: string, content: string) => {
    if (!businessPlanData) return;
    updateData({ 
      businessPlanData: {
        ...businessPlanData,
        sections: businessPlanData.sections.map(sec => 
          sec.id === sectionId ? { ...sec, content } : sec
        ),
      }
    });
  };

  const handleCurrencyChange = (newCurrency: 'USD' | 'INR') => {
    updateData({ currency: newCurrency });
  };

  const handleConversionRateChange = (newRate: number) => {
    updateData({ conversionRate: newRate });
  };
  
  React.useEffect(() => {
    if (!params || !customerEngagements) return;

    const calculateProjections = () => {
        const data: ProjectionDataPoint[] = [];
        let cumulativeRevenue = 0;
        let cumulativeCosts = 0;
        
        const monthlyInfraCost = params.annualInfraCost / 12;
        const monthlyTravelCost = params.annualTravelBudget / 12;
        const monthlyProductDesignCost = params.annualProductDesignCost / 12;
        const monthlyLegalCost = params.annualLegalCost / 12;
        const monthlyAdminCost = params.annualAdminCost / 12;
        
        const subscribedCustomers = new Set<string>();

        for (let month = 1; month <= params.projectionMonths; month++) {
            const currentYear = PROJECTION_START_YEAR + Math.floor((month - 1) / 12);
            const currentMonthInYear = ((month - 1) % 12) + 1;

            // DYNAMIC SALARY CALCULATION
            const activeSalaries = params.detailedSalaries.filter(s => {
                if (s.hasStarted) return true;
                if (!s.startDate) return false;
                const startMonthIndex = (s.startDate.year - PROJECTION_START_YEAR) * 12 + s.startDate.month;
                return month >= startMonthIndex;
            });

            const monthlySalaryCost = activeSalaries.reduce((sum, s) => {
                const startYear = s.hasStarted ? PROJECTION_START_YEAR : s.startDate!.year;
                const yearsWorked = currentYear - startYear;
                const adjustedSalary = s.salary * Math.pow(ANNUAL_SALARY_INCREASE_RATE, yearsWorked);
                return sum + adjustedSalary;
            }, 0) / 12;

            let oneTimeRevenue = 0;
            let monthlyRecurringRevenue = 0;
            
            customerEngagements.forEach(eng => {
                const pocDateObj = new Date(eng.pocDate.year, eng.pocDate.month - 1);
                pocDateObj.setMonth(pocDateObj.getMonth() + 4);
                const pocRealizationYear = pocDateObj.getFullYear();
                const pocRealizationMonth = pocDateObj.getMonth() + 1;
                
                if (pocRealizationYear === currentYear && pocRealizationMonth === currentMonthInYear) {
                    oneTimeRevenue += eng.pocRevenue;
                }
                const subStartMonthIndex = (eng.subscriptionStartDate.year - PROJECTION_START_YEAR) * 12 + eng.subscriptionStartDate.month;
                if (month >= subStartMonthIndex) {
                    monthlyRecurringRevenue += (eng.platformSubscription + eng.appSubscription) / 12;
                    if (eng.category === 'Engaged' || eng.category === 'Acquired') {
                        subscribedCustomers.add(eng.customerName);
                    }
                }
            });

            const totalMonthlyRevenue = oneTimeRevenue + monthlyRecurringRevenue;
            const totalMonthlyCosts = monthlySalaryCost + monthlyInfraCost + monthlyTravelCost + monthlyProductDesignCost + monthlyLegalCost + monthlyAdminCost;

            cumulativeRevenue += totalMonthlyRevenue;
            cumulativeCosts += totalMonthlyCosts;
            const netCashFlow = totalMonthlyRevenue - totalMonthlyCosts;
            const cumulativeNet = cumulativeRevenue - cumulativeCosts;
            const totalCustomers = subscribedCustomers.size;

            data.push({
                month,
                totalMonthlyRevenue,
                totalMonthlyCosts,
                netCashFlow,
                cumulativeRevenue,
                cumulativeCosts,
                cumulativeNet,
                totalCustomers,
            });
        }
        setProjectionData(data);
    };

    calculateProjections();
  }, [params, customerEngagements]);
  
  const formatCurrency = React.useCallback((value: number, options: Intl.NumberFormatOptions = {}) => {
    const rate = currency === 'INR' ? conversionRate : 1;
    const code = currency === 'INR' ? 'INR' : 'USD';
    const finalValue = value * rate;

    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: code,
      notation: 'compact',
      maximumFractionDigits: 0,
      ...options,
    }).format(finalValue);
  }, [currency, conversionRate]);

  const kpiData: KpiData | null = React.useMemo(() => {
    if (projectionData.length === 0 || !params || !customerEngagements) return null;

    const targetAccountList = customerEngagements.filter(e => e.category === 'Target' || e.category === 'Qualified').length;
    const qualifiedOpportunities = customerEngagements.filter(e => e.category === 'Qualified').length;
    const pocPilotsEngaged = customerEngagements.filter(e => e.category === 'Engaged').length;
    const logosAcquired = customerEngagements.filter(e => e.category === 'Acquired').length;
    
    const customersForAcv = customerEngagements;
    const totalArrForAcv = customersForAcv.reduce((sum, e) => sum + e.platformSubscription + e.appSubscription, 0);
    const acv = customersForAcv.length > 0 ? totalArrForAcv / customersForAcv.length : 0;

    const years = [2026, 2027, 2028];
    const arrPlatform: YearlyValues = { '2026': 0, '2027': 0, '2028': 0 };
    const arrApps: YearlyValues = { '2026': 0, '2027': 0, '2028': 0 };
    const grossRevenue: YearlyValues = { '2026': 0, '2027': 0, '2028': 0 };
    
    years.forEach(year => {
        const yearKey = String(year) as keyof YearlyValues;
        const activeSubscriptions = customerEngagements.filter(eng => 
            eng.subscriptionStartDate.year <= year
        );
        arrPlatform[yearKey] = activeSubscriptions.reduce((sum, eng) => sum + eng.platformSubscription, 0);
        arrApps[yearKey] = activeSubscriptions.reduce((sum, eng) => sum + eng.appSubscription, 0);

        let totalYearlyRevenue = 0;
        customerEngagements.forEach(eng => {
            if (eng.subscriptionStartDate.year <= year) {
                totalYearlyRevenue += eng.platformSubscription + eng.appSubscription;
            }
            const pocDateObj = new Date(eng.pocDate.year, eng.pocDate.month - 1);
            pocDateObj.setMonth(pocDateObj.getMonth() + 4); 
            const pocRealizationYear = pocDateObj.getFullYear();
            if (pocRealizationYear === year) {
                totalYearlyRevenue += eng.pocRevenue;
            }
        });
        grossRevenue[yearKey] = totalYearlyRevenue;
    });
    
    const annualBurn: YearlyValues = { '2026': 0, '2027': 0, '2028': 0 };
    projectionData.forEach(p => {
        const year = PROJECTION_START_YEAR + Math.floor((p.month - 1) / 12);
        if (year >= 2026 && year <= 2028) {
            const yearKey = String(year) as keyof YearlyValues;
            annualBurn[yearKey] += p.totalMonthlyCosts;
        }
    });
    
    const finalMonth = projectionData[projectionData.length - 1];
    const breakEvenMonth = projectionData.find(p => p.cumulativeNet >= 0)?.month;
    const netPosition = finalMonth.cumulativeNet;
    const finalCustomers = finalMonth.totalCustomers;

    return {
        targetAccountList,
        qualifiedOpportunities,
        pocPilotsEngaged,
        logosAcquired,
        acv,
        finalCustomers,
        breakEvenMonth,
        netPosition,
        arrPlatform,
        arrApps,
        grossRevenue,
        annualBurn,
    };
  }, [projectionData, params, customerEngagements]);
  

  const handleKpiClick = (kpiId: string) => {
      if (!customerEngagements || !kpiData) return;

      let title = '';
      let content: React.ReactNode = null;

      const renderCustomerList = (customers: CustomerEngagement[], showValue: (eng: CustomerEngagement) => number = () => 0, valueLabel: string = '') => (
          <ul className="divide-y divide-slate-200 dark:divide-slate-700">
              {customers.length > 0 ? customers.map(eng => (
                  <li key={eng.id} className="py-3 flex justify-between items-center">
                      <div>
                          <p className="font-semibold text-slate-800 dark:text-slate-200">{eng.customerName}</p>
                          <p className="text-sm text-slate-500 dark:text-slate-400">{eng.industry}</p>
                      </div>
                      {valueLabel && <p className="text-lg font-bold text-indigo-600 dark:text-indigo-400">{formatCurrency(showValue(eng))}</p>}
                  </li>
              )) : <p className="text-center text-slate-500 dark:text-slate-400 py-4">No customers match this category.</p>}
          </ul>
      );
      
      const renderYearlyCustomerList = (yearlyData: YearlyValues, getEngagementsForYear: (year: number) => CustomerEngagement[], getValueForEngagement: (eng: CustomerEngagement) => number) => (
          <div className="space-y-6">
              {Object.entries(yearlyData).map(([year, total]) => (
                  <div key={year}>
                      <div className="flex justify-between items-baseline mb-2 pb-1 border-b border-slate-200 dark:border-slate-700">
                          <h3 className="text-lg font-semibold text-slate-700 dark:text-slate-300">{year}</h3>
                          <span className="text-lg font-bold text-indigo-600 dark:text-indigo-400">{formatCurrency(total)}</span>
                      </div>
                      {renderCustomerList(getEngagementsForYear(Number(year)), getValueForEngagement, 'Value')}
                  </div>
              ))}
          </div>
      );

      switch (kpiId) {
          case 'targetAccountList':
              title = 'Target Account List';
              content = renderCustomerList(customerEngagements.filter(e => e.category === 'Target' || e.category === 'Qualified'));
              break;
          case 'qualifiedOpportunities':
              title = 'Qualified Opportunities';
              content = renderCustomerList(customerEngagements.filter(e => e.category === 'Qualified'));
              break;
          case 'pocPilotsEngaged':
              title = 'POCs/Pilots Engaged';
              content = renderCustomerList(customerEngagements.filter(e => e.category === 'Engaged'));
              break;
          case 'logosAcquired':
              title = 'Logos Acquired';
              content = renderCustomerList(customerEngagements.filter(e => e.category === 'Acquired'));
              break;
          case 'acv':
              title = 'Annual Contract Value Breakdown';
              content = renderCustomerList(customerEngagements, eng => eng.platformSubscription + eng.appSubscription, 'ACV');
              break;
          case 'arrPlatform':
              title = 'ARR - Platform Breakdown';
              content = renderYearlyCustomerList(kpiData.arrPlatform, 
                  (year) => customerEngagements.filter(e => e.subscriptionStartDate.year <= year),
                  (eng) => eng.platformSubscription
              );
              break;
          case 'arrApps':
              title = 'ARR - Apps Breakdown';
              content = renderYearlyCustomerList(kpiData.arrApps, 
                  (year) => customerEngagements.filter(e => e.subscriptionStartDate.year <= year),
                  (eng) => eng.appSubscription
              );
              break;
          case 'grossRevenue':
              title = 'Gross Revenue Breakdown by Customer';
               content = <RevenueBreakdownChart engagements={customerEngagements} startYear={PROJECTION_START_YEAR} formatCurrency={formatCurrency} />;
              break;
          case 'annualBurn':
              title = 'Annual Burn Breakdown';
              content = params ? <BurnChart params={params} formatCurrency={formatCurrency} startYear={PROJECTION_START_YEAR} /> : null;
              break;
          default:
              return;
      }

      setKpiModalState({ isOpen: true, title, content });
  };


  // Show login page if not authenticated
  if (authLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-slate-50 dark:bg-slate-900">
        <div className="flex flex-col items-center">
          <svg className="animate-spin -ml-1 mr-3 h-10 w-10 text-indigo-600" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
          <p className="mt-4 text-lg text-slate-700 dark:text-slate-300">Loading...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <LoginPage onSignIn={signInWithGoogle} error={authError} loading={authLoading} />;
  }

  // Show loading state while data loads
  if (isFirebaseLoading || !params || !customerEngagements || !businessPlanData) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-slate-50 dark:bg-slate-900">
        <div className="flex flex-col items-center">
          <svg className="animate-spin -ml-1 mr-3 h-10 w-10 text-indigo-600" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
          <p className="mt-4 text-lg text-slate-700 dark:text-slate-300">Loading Financial Model...</p>
          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
            Signed in as {user.email}
          </p>
          {firebaseError && (
            <p className="mt-2 text-sm text-red-600 dark:text-red-400">
              Firebase Error: {firebaseError}
            </p>
          )}
          {isConnected && (
            <p className="mt-2 text-sm text-green-600 dark:text-green-400">
              Connected to workspace: {workspaceId}
            </p>
          )}
        </div>
      </div>
    );
  }

  const controlsPanel = (
    <ControlsPanel 
        params={params} 
        isSticky={isLargeScreen && isSplitViewEnabled}
        panelWidth={panelWidth}
        onParamChange={handleParamChange} 
        onSalariesButtonClick={() => setSalaryModalOpen(true)}
        currency={currency}
        setCurrency={handleCurrencyChange}
        conversionRate={conversionRate}
        setConversionRate={handleConversionRateChange}
        formatCurrency={formatCurrency}
        projectionData={projectionData}
        kpiData={kpiData}
        customerEngagements={customerEngagements}
        onOpenTimelineDetailModal={handleOpenTimelineDetailModal}
        onAddCustomerClick={() => handleOpenEngagementModal()}
        onClearEngagementsClick={() => setClearConfirmOpen(true)}
        onViewEngagementsClick={() => setEngagementListModalOpen(true)}
        startYear={PROJECTION_START_YEAR}
    />
  );

  const dashboardPanel = kpiData && (
    <Dashboard 
        projectionData={projectionData} 
        kpiData={kpiData} 
        formatCurrency={formatCurrency} 
        onKpiClick={handleKpiClick} 
        startYear={PROJECTION_START_YEAR}
    />
  );

  return (
    <div className="min-h-screen text-slate-800 dark:text-slate-200">
      <Header 
        isMenuOpen={isMenuOpen}
        setMenuOpen={setMenuOpen}
        onImportModelClick={handleImportClick}
        onExportModelClick={handleExportModel}
        onResetToFactoryClick={handleResetToFactory}
        workspaceId={workspaceId}
        isConnected={isConnected}
        onShareWorkspace={handleShareWorkspace}
        onNewWorkspace={handleNewWorkspace}
        userEmail={user?.email}
        onSignOut={signOut}
      />
      <input type="file" ref={fileInputRef} onChange={handleFileChange} style={{ display: 'none' }} accept=".json" />
      <div className="sticky top-[64px] z-10 bg-slate-50/80 dark:bg-slate-900/80 backdrop-blur-sm border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-screen-xl mx-auto flex justify-between items-center py-3 px-4 sm:px-6 lg:px-8">
            <div className="flex-1"></div> {/* Spacer Left */}
            <div className="flex-1 flex justify-center">
                <div className="inline-flex rounded-md shadow-sm" role="group">
                    <button
                        onClick={() => setActiveView('canvas')}
                        type="button"
                        className={`inline-flex items-center px-4 py-2 text-sm font-medium border rounded-l-lg transition-colors duration-200 ${
                            activeView === 'canvas'
                            ? 'bg-indigo-600 text-white border-indigo-600 z-10'
                            : 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700'
                        }`}
                    >
                        <ClipboardDocumentListIcon className="w-4 h-4 mr-2" />
                        Executive Summary
                    </button>
                    <button
                        onClick={() => setActiveView('modeler')}
                        type="button"
                        className={`inline-flex items-center px-4 py-2 text-sm font-medium border-t border-b border-r rounded-r-lg transition-colors duration-200 ${
                            activeView === 'modeler'
                            ? 'bg-indigo-600 text-white border-indigo-600 z-10'
                            : 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700'
                        }`}
                    >
                        <BanknotesIcon className="w-4 h-4 mr-2" />
                        Financial Model
                    </button>
                </div>
            </div>
            <div className="flex-1 flex justify-end">
                {isLargeScreen && activeView === 'modeler' && (
                    <button
                        onClick={() => setIsSplitViewEnabled(!isSplitViewEnabled)}
                        type="button"
                        className={`p-2 rounded-md transition-colors duration-200 ${
                            isSplitViewEnabled
                            ? 'bg-indigo-100 dark:bg-indigo-900/50 text-indigo-600 dark:text-indigo-400'
                            : 'bg-white dark:bg-slate-800 text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700'
                        }`}
                        title={isSplitViewEnabled ? "Disable split view" : "Enable split view"}
                    >
                        <RectangleSplitIcon className="w-5 h-5" />
                    </button>
                )}
            </div>
        </div>
      </div>
      <main className="p-4 sm:p-6 lg:p-8">

        {activeView === 'modeler' ? (
          <div className="max-w-screen-xl mx-auto">
            {(isLargeScreen && isSplitViewEnabled) ? (
              <div className="flex">
                 {!isPanelCollapsed && (
                  <div style={{ width: `${panelWidth}px` }}>
                      {controlsPanel}
                   </div>
                 )}
                 <div
                      onMouseDown={handleMouseDown}
                      className="group w-2.5 flex-shrink-0 cursor-col-resize flex items-center justify-center"
                  >
                      <button
                          onClick={() => setIsPanelCollapsed(!isPanelCollapsed)}
                          className="w-5 h-8 bg-slate-200 dark:bg-slate-700 text-slate-500 dark:text-slate-400 rounded-sm hover:bg-indigo-100 dark:hover:bg-indigo-900/50 flex items-center justify-center transition-opacity opacity-0 group-hover:opacity-100"
                          aria-label={isPanelCollapsed ? "Show Controls" : "Hide Controls"}
                      >
                         <ChevronLeftIcon className={`w-4 h-4 transition-transform ${isPanelCollapsed ? 'rotate-180' : ''}`} />
                      </button>
                  </div>
                <div className="flex-grow">
                  {dashboardPanel}
                </div>
              </div>
            ) : (
              <div className="space-y-8">
                {controlsPanel}
                {dashboardPanel}
              </div>
            )}
          </div>
        ) : (
          <BusinessPlanCanvas 
            data={businessPlanData} 
            onDataChange={handleBusinessPlanChange}
            onSectionChange={handleSectionChange}
            editingSectionId={editingSectionId}
            setEditingSectionId={setEditingSectionId}
          />
        )}
      </main>
      <SalaryModal
        isOpen={isSalaryModalOpen}
        onClose={() => setSalaryModalOpen(false)}
        initialSalaries={params.detailedSalaries}
        onSave={handleSalariesChange}
        currency={currency}
        conversionRate={conversionRate}
      />
      <EngagementModal 
        isOpen={engagementModalState.isOpen}
        onClose={handleCloseEngagementModal}
        onSave={handleSaveEngagement}
        selectedDate={engagementModalState.selectedDate}
        engagementToEdit={editingEngagement}
        currency={currency}
        conversionRate={conversionRate}
        startYear={PROJECTION_START_YEAR}
      />
      <ConfirmationModal
        isOpen={isClearConfirmOpen}
        onClose={() => setClearConfirmOpen(false)}
        onConfirm={handleClearEngagements}
        title="Clear All Engagements"
        message="Are you sure you want to delete all customer engagements? This action is irreversible and will reset your revenue projections."
      />
      <ConfirmationModal
        isOpen={deleteConfirmState.isOpen}
        onClose={handleCloseDeleteConfirm}
        onConfirm={handleDeleteEngagement}
        title="Delete Engagement"
        message="Are you sure you want to delete this engagement? This action cannot be undone."
      />
       <ConfirmationModal
        isOpen={isResetConfirmOpen}
        onClose={() => setResetConfirmOpen(false)}
        onConfirm={confirmResetToFactory}
        title="Reset to Factory Defaults"
        message="Are you sure you want to reset all data? This will clear your current session, restoring the application to its original state. This action cannot be undone."
      />
      <EngagementListModal
        isOpen={isEngagementListModalOpen}
        onClose={() => setEngagementListModalOpen(false)}
        engagements={customerEngagements}
        onEdit={handleEditEngagement}
        onDelete={handleOpenDeleteConfirm}
        formatCurrency={formatCurrency}
        onAddCustomer={handleAddFromList}
      />
      <TimelineDetailModal
        isOpen={timelineDetailModalState.isOpen}
        onClose={handleCloseTimelineDetailModal}
        date={timelineDetailModalState.date}
        engagements={customerEngagements}
        formatCurrency={formatCurrency}
        startYear={PROJECTION_START_YEAR}
        numYears={params.projectionMonths / 12}
      />
      <KpiDetailModal
        isOpen={kpiModalState.isOpen}
        onClose={() => setKpiModalState({ isOpen: false, title: '', content: null })}
        title={kpiModalState.title}
      >
        {kpiModalState.content}
      </KpiDetailModal>
    </div>
  );
};

export default App;