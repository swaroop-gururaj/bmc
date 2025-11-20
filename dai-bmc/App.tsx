
import * as React from 'react';
import { FinancialParams, ProjectionDataPoint, BusinessPlanState, SalaryDetail, KpiData, CustomerEngagement, YearlyValues, WorkspaceModelData, ScenarioShareSettings, ScenarioFavoriteEntry } from './types';
import ControlsPanel from './components/ControlsPanel';
import Dashboard from './components/Dashboard';
import Header from './components/Header';
import BusinessPlanCanvas from './components/BusinessPlanCanvas';
import SalaryModal from './components/SalaryModal';
import { BanknotesIcon, ClipboardDocumentListIcon, ChevronLeftIcon, RectangleSplitIcon, PencilIcon, StarIcon, CheckIcon } from './components/icons';
import { v4 as uuidv4 } from 'uuid';
import EngagementModal from './components/EngagementModal';
import ConfirmationModal from './components/ConfirmationModal';
import EngagementListModal from './components/EngagementListModal';
import TimelineDetailModal from './components/TimelineDetailModal';
import KpiDetailModal from './components/KpiDetailModal';
import BurnChart from './components/BurnChart';
import RevenueBreakdownChart from './components/RevenueBreakdownChart';
import { useFirebaseSync, createNewWorkspace, getShareableLink } from './hooks/useFirebaseSync';
import { useScenarioPlanning, MAX_SCENARIO_FAVORITES } from './hooks/useScenarioPlanning';
import { useAuth } from './hooks/useAuth';
import LoginPage from './components/LoginPage';
import ScenarioPlanningModal from './components/ScenarioPlanningModal';
import FavoritesBanner from './components/FavoritesBanner';
import { ALLOWED_EMAILS } from './config/allowedUsers';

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

type EditableWorkspaceData = {
  params: FinancialParams;
  customerEngagements: CustomerEngagement[];
  businessPlanData: BusinessPlanState;
  currency: 'USD' | 'INR';
  conversionRate: number;
};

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
  const [isEditMode, setIsEditMode] = React.useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = React.useState(false);
  const [draftData, setDraftData] = React.useState<EditableWorkspaceData | null>(null);
  const [isScenarioModalOpen, setScenarioModalOpen] = React.useState(false);
  const [activeScenarioId, setActiveScenarioId] = React.useState<string | null>(null);
  const [isFavoritesDropdownOpen, setFavoritesDropdownOpen] = React.useState(false);
  const favoritesDropdownRef = React.useRef<HTMLDivElement>(null);
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  
  // Load current model from localStorage
  const [currentModelId, setCurrentModelId] = React.useState<string | null>(() => {
    try {
      const saved = localStorage.getItem('bmc_current_model_id');
      return saved && saved !== '' ? saved : null;
    } catch {
      return null;
    }
  });
  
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

  const workingParams = isEditMode && draftData ? draftData.params : params;
  const workingCustomerEngagements = isEditMode && draftData ? draftData.customerEngagements : customerEngagements;
  const workingBusinessPlanData = isEditMode && draftData ? draftData.businessPlanData : businessPlanData;
  const workingCurrency = isEditMode && draftData ? draftData.currency : currency;
  const workingConversionRate = isEditMode && draftData ? draftData.conversionRate : conversionRate;

  const allowedScenarioUsers = React.useMemo(
    () => (ALLOWED_EMAILS ?? []).filter((email): email is string => Boolean(email)),
    []
  );

  const {
    scenarios: scenarioRecords,
    favorites: scenarioFavorites,
    isSaving: isScenarioSaving,
    saveScenario,
    updateScenarioShare,
    updateScenario,
    favoriteScenario,
    renameFavorite: renameScenarioFavorite,
    removeFavorite: removeScenarioFavorite,
    deleteScenario,
  } = useScenarioPlanning({
    workspaceId: workspaceId ?? null,
    currentUserEmail: user?.email ?? null,
    currentUserName: user?.displayName ?? user?.email ?? null,
  });

  const currentUserEmailLower = user?.email?.toLowerCase() ?? null;

  const visibleScenarios = React.useMemo(() => {
    if (!currentUserEmailLower) return [];
    return scenarioRecords.filter((scenario) => {
      const ownerEmail = scenario.savedByEmail?.toLowerCase();
      if (ownerEmail === currentUserEmailLower) return true;
      const visibility = scenario.shareSettings?.visibility || 'private';
      if (visibility === 'all') return true;
      if (visibility === 'custom') {
        const recipients = scenario.shareSettings?.sharedWith || [];
        return recipients.some(
          (recipient) => recipient.toLowerCase() === currentUserEmailLower
        );
      }
      return false;
    });
  }, [scenarioRecords, currentUserEmailLower]);

  const ownedScenarioIds = React.useMemo(() => {
    const owned = new Set<string>();
    if (!currentUserEmailLower) return owned;
    visibleScenarios.forEach((scenario) => {
      if (scenario.savedByEmail?.toLowerCase() === currentUserEmailLower) {
        owned.add(scenario.id);
      }
    });
    return owned;
  }, [visibleScenarios, currentUserEmailLower]);

  const favoriteQuickList = React.useMemo(() => {
    const entries = Object.entries(scenarioFavorites || {}) as Array<
      [string, ScenarioFavoriteEntry]
    >;
    return entries
      .map(([scenarioId, entry]) => {
        const scenario = visibleScenarios.find((item) => item.id === scenarioId);
        if (!scenario) return null;
        return {
          scenarioId,
          alias: entry.alias || scenario.title,
          title: scenario.title,
          createdAt: entry.createdAt ?? 0,
        };
      })
      .filter(
        Boolean
      ) as { scenarioId: string; alias: string; title: string; createdAt: number }[];
  }, [scenarioFavorites, visibleScenarios]);

  const favoriteBannerList = React.useMemo(
    () =>
      (favoriteQuickList || [])
        .sort((a, b) => b.createdAt - a.createdAt),
    [favoriteQuickList]
  );

  // Build favorites dropdown list with current model first
  const favoritesDropdownList = React.useMemo(() => {
    const list: Array<{ id: string | null; label: string; isCurrent: boolean; isFavorite: boolean }> = [];
    
    // Check if current model is a favorite
    const currentIsFavorite = currentModelId && favoriteBannerList && favoriteBannerList.some(f => f.scenarioId === currentModelId);
    
    // Check if we have unsaved changes (current working model)
    const hasCurrentWorkingModel = !currentModelId && (isEditMode || hasUnsavedChanges);
    
    // Build favorites list, marking current if it's a favorite
    const favoritesWithCurrent: Array<{ id: string; label: string; isCurrent: boolean; isFavorite: boolean; createdAt: number }> = [];
    (favoriteBannerList || []).forEach(favorite => {
      favoritesWithCurrent.push({
        id: favorite.scenarioId,
        label: favorite.alias,
        isCurrent: favorite.scenarioId === currentModelId,
        isFavorite: true,
        createdAt: favorite.createdAt,
      });
    });
    
    // Sort: current favorite first, then by creation date
    favoritesWithCurrent.sort((a, b) => {
      if (a.isCurrent && !b.isCurrent) return -1;
      if (!a.isCurrent && b.isCurrent) return 1;
      return b.createdAt - a.createdAt;
    });
    
    // Add current model first if it's not a favorite
    if (currentModelId && !currentIsFavorite) {
      const currentScenario = visibleScenarios.find(s => s.id === currentModelId);
      if (currentScenario) {
        list.push({
          id: null,
          label: `Current: ${currentScenario.title}`,
          isCurrent: true,
          isFavorite: false,
        });
      }
    } else if (hasCurrentWorkingModel && !currentModelId) {
      // Show current working model if no saved scenario is loaded
      try {
        const savedData = localStorage.getItem('bmc_current_model_data');
        if (savedData) {
          list.push({
            id: null,
            label: 'Current: Working Model',
            isCurrent: true,
            isFavorite: false,
          });
        }
      } catch (e) {
        // Ignore
      }
    }
    
    // Add favorites (current favorite will be first due to sorting)
    favoritesWithCurrent.forEach(favorite => {
      list.push({
        id: favorite.id,
        label: favorite.label,
        isCurrent: favorite.isCurrent,
        isFavorite: favorite.isFavorite,
      });
    });
    
    return list;
  }, [currentModelId, favoriteBannerList, visibleScenarios, isEditMode, hasUnsavedChanges]);

  // Close dropdown when clicking outside
  React.useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (favoritesDropdownRef.current && !favoritesDropdownRef.current.contains(event.target as Node)) {
        setFavoritesDropdownOpen(false);
      }
    };
    if (isFavoritesDropdownOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [isFavoritesDropdownOpen]);

  // Resizable panel state
  const [isPanelCollapsed, setIsPanelCollapsed] = React.useState(false);
  const [panelWidth, setPanelWidth] = React.useState(DEFAULT_PANEL_WIDTH);
  const isResizing = React.useRef(false);

  // Responsive layout check
  const isLargeScreen = useMediaQuery('(min-width: 1024px)');
  const [isSplitViewEnabled, setIsSplitViewEnabled] = React.useState(true);

  // Model Management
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

  const handleLoadJsonModelClick = () => {
    fileInputRef.current?.click();
    setMenuOpen(false);
  };

  const handleExportPdfClick = () => {
    setMenuOpen(false);
    requestAnimationFrame(() => {
      window.print();
    });
  };

  const handleJsonFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const text = e.target?.result;
        if (typeof text !== 'string') throw new Error('File could not be read');
        const importedData = JSON.parse(text);
        if (importedData.params && importedData.customerEngagements && importedData.businessPlanData) {
          updateData({
            params: importedData.params,
            customerEngagements: importedData.customerEngagements,
            businessPlanData: importedData.businessPlanData,
            currency: importedData.currency || 'USD',
            conversionRate: importedData.conversionRate || 89,
          });
          alert('Model loaded successfully.');
        } else {
          throw new Error('Invalid model file format.');
        }
      } catch (error) {
        console.error('Failed to load model:', error);
        alert(`Error loading file: ${error instanceof Error ? error.message : 'Unknown error'}`);
      } finally {
        if (event.target) {
          event.target.value = '';
        }
      }
    };
    reader.readAsText(file);
  };

  const handleNewWorkspace = () => {
    if (confirm('Create a new workspace? This will load a fresh workspace with default data.')) {
      createNewWorkspace();
    }
    setMenuOpen(false);
  };

  const resetEditingState = React.useCallback(() => {
    setSalaryModalOpen(false);
    setEngagementModalState({ isOpen: false, selectedDate: null });
    setEditingEngagement(null);
    setEngagementListModalOpen(false);
    setClearConfirmOpen(false);
    setDeleteConfirmState({ isOpen: false, engagementId: null });
    setEditingSectionId(null);
  }, []);

  const snapshotWorkspaceData = React.useCallback((): EditableWorkspaceData | null => {
    if (!params || !customerEngagements || !businessPlanData) return null;
    return {
      params: JSON.parse(JSON.stringify(params)),
      customerEngagements: JSON.parse(JSON.stringify(customerEngagements)),
      businessPlanData: JSON.parse(JSON.stringify(businessPlanData)),
      currency,
      conversionRate,
    };
  }, [params, customerEngagements, businessPlanData, currency, conversionRate]);

  const handleEnterEditMode = React.useCallback(() => {
    const snapshot = snapshotWorkspaceData();
    if (!snapshot) return;
    setDraftData(snapshot);
    setIsEditMode(true);
    setHasUnsavedChanges(false);
    // Save current model to localStorage when entering edit mode
    try {
      localStorage.setItem('bmc_current_model_data', JSON.stringify({
        params: snapshot.params,
        customerEngagements: snapshot.customerEngagements,
        businessPlanData: snapshot.businessPlanData,
        currency: snapshot.currency,
        conversionRate: snapshot.conversionRate,
      }));
      setCurrentModelId(null);
      localStorage.setItem('bmc_current_model_id', '');
    } catch (e) {
      console.error('Failed to save current model:', e);
    }
  }, [snapshotWorkspaceData]);

  const handleCancelEditMode = React.useCallback(() => {
    setIsEditMode(false);
    setHasUnsavedChanges(false);
    setDraftData(null);
    resetEditingState();
  }, [resetEditingState]);

  const handleSaveChanges = React.useCallback(() => {
    if (!draftData) return;
    updateData({
      params: draftData.params,
      customerEngagements: draftData.customerEngagements,
      businessPlanData: draftData.businessPlanData,
      currency: draftData.currency,
      conversionRate: draftData.conversionRate,
    });
    // Save current model to localStorage after saving
    try {
      localStorage.setItem('bmc_current_model_data', JSON.stringify({
        params: draftData.params,
        customerEngagements: draftData.customerEngagements,
        businessPlanData: draftData.businessPlanData,
        currency: draftData.currency,
        conversionRate: draftData.conversionRate,
      }));
      setCurrentModelId(null);
      localStorage.setItem('bmc_current_model_id', '');
    } catch (e) {
      console.error('Failed to save current model:', e);
    }
    setIsEditMode(false);
    setHasUnsavedChanges(false);
    setDraftData(null);
    resetEditingState();
  }, [draftData, resetEditingState, updateData]);

  const mutateDraftData = React.useCallback(
    (mutator: (prev: EditableWorkspaceData) => EditableWorkspaceData) => {
      setDraftData(prev => {
        if (!prev) return prev;
        const next = mutator(prev);
        if (next !== prev) {
          setHasUnsavedChanges(true);
        }
        return next;
      });
    },
    [setHasUnsavedChanges]
  );

  const buildWorkspacePayload = React.useCallback((): WorkspaceModelData | null => {
    const source =
      isEditMode && draftData
        ? draftData
        : params && customerEngagements && businessPlanData
        ? ({
            params,
            customerEngagements,
            businessPlanData,
            currency,
            conversionRate,
          } as WorkspaceModelData)
        : null;

    if (!source) return null;

    return {
      params: JSON.parse(JSON.stringify(source.params)),
      customerEngagements: JSON.parse(JSON.stringify(source.customerEngagements)),
      businessPlanData: JSON.parse(JSON.stringify(source.businessPlanData)),
      currency: source.currency,
      conversionRate: source.conversionRate,
    };
  }, [
    isEditMode,
    draftData,
    params,
    customerEngagements,
    businessPlanData,
    currency,
    conversionRate,
  ]);

  React.useEffect(() => {
    if (!isEditMode) return;

    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
      return '';
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isEditMode]);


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
    if (!isEditMode) {
      handleEnterEditMode();
    }
    mutateDraftData(prev => ({
      ...prev,
      params: {
        ...prev.params,
        [key]: value,
      },
    }));
  };
  
  const handleOpenEngagementModal = (date?: { month: number; year: number }) => {
    if (!isEditMode) {
      handleEnterEditMode();
    }
    setEditingEngagement(null);
    setEngagementModalState({ isOpen: true, selectedDate: date || null });
  };

  const handleOpenSalaryModal = () => {
    if (!isEditMode) {
      handleEnterEditMode();
    }
    setSalaryModalOpen(true);
  };

  const handleOpenEngagementListModal = () => {
    if (!isEditMode) {
      handleEnterEditMode();
    }
    setEngagementListModalOpen(true);
  };

  const handleRequestClearEngagements = () => {
    if (!isEditMode) {
      handleEnterEditMode();
    }
    setClearConfirmOpen(true);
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
    if (!isEditMode) {
      handleEnterEditMode();
    }
    mutateDraftData(prev => {
      let updatedEngagements: CustomerEngagement[];
      if (engagement.id) {
        updatedEngagements = prev.customerEngagements.map(e =>
          e.id === engagement.id ? ({ ...e, ...engagement } as CustomerEngagement) : e
        );
      } else {
        updatedEngagements = [
          ...prev.customerEngagements,
          { ...engagement, id: uuidv4() } as CustomerEngagement,
        ];
      }

      return {
        ...prev,
        customerEngagements: updatedEngagements,
      };
    });
    handleCloseEngagementModal();
  };

  const handleEditEngagement = (engagementId: string) => {
      if (!isEditMode) {
        handleEnterEditMode();
      }
      const sourceEngagements = draftData?.customerEngagements || customerEngagements;
      const engagement = sourceEngagements?.find(e => e.id === engagementId);
      if (engagement) {
        setEditingEngagement(engagement);
        setEngagementListModalOpen(false);
        setEngagementModalState({ isOpen: true, selectedDate: null });
      }
  };

  const handleClearEngagements = () => {
    if (!isEditMode) {
      handleEnterEditMode();
    }
    mutateDraftData(prev => ({
      ...prev,
      customerEngagements: [],
    }));
    setClearConfirmOpen(false);
  };

  const handleOpenDeleteConfirm = (engagementId: string) => {
    if (!isEditMode) {
      handleEnterEditMode();
    }
    setDeleteConfirmState({ isOpen: true, engagementId });
  };

  const handleCloseDeleteConfirm = () => {
    setDeleteConfirmState({ isOpen: false, engagementId: null });
  };

  const handleDeleteEngagement = () => {
    if (!isEditMode) {
      handleEnterEditMode();
    }
    if (!deleteConfirmState.engagementId) {
      handleCloseDeleteConfirm();
      return;
    }
    mutateDraftData(prev => ({
      ...prev,
      customerEngagements: prev.customerEngagements.filter(e => e.id !== deleteConfirmState.engagementId),
    }));
    handleCloseDeleteConfirm();
  };
  
  const handleAddFromList = () => {
    setEngagementListModalOpen(false);
    handleOpenEngagementModal();
  };

  const handleSalariesChange = (salaries: SalaryDetail[]) => {
      if (!isEditMode) {
        handleEnterEditMode();
      }
      mutateDraftData(prev => ({
        ...prev,
        params: {
          ...prev.params,
          detailedSalaries: salaries,
        },
      }));
  };
  
  const handleBusinessPlanChange = (field: keyof Omit<BusinessPlanState, 'sections'>, value: string) => {
    if (!isEditMode) {
      handleEnterEditMode();
    }
    mutateDraftData(prev => ({
      ...prev,
      businessPlanData: {
        ...prev.businessPlanData,
        [field]: value,
      },
    }));
  };

  const handleSectionChange = (sectionId: string, content: string) => {
    if (!isEditMode) {
      handleEnterEditMode();
    }
    mutateDraftData(prev => ({
      ...prev,
      businessPlanData: {
        ...prev.businessPlanData,
        sections: prev.businessPlanData.sections.map(sec =>
          sec.id === sectionId ? { ...sec, content } : sec
        ),
      },
    }));
  };

  const handleCurrencyChange = (newCurrency: 'USD' | 'INR') => {
    if (!isEditMode) {
      handleEnterEditMode();
    }
    mutateDraftData(prev => ({
      ...prev,
      currency: newCurrency,
    }));
  };

  const handleConversionRateChange = (newRate: number) => {
    if (!isEditMode) {
      handleEnterEditMode();
    }
    mutateDraftData(prev => ({
      ...prev,
      conversionRate: newRate,
    }));
  };

  const handleScenarioSave = React.useCallback(
    async ({ title, description }: { title: string; description: string }) => {
      const payload = buildWorkspacePayload();
      if (!payload) {
        alert('Model data is not yet available. Please wait for the workspace to finish loading.');
        return;
      }
      const scenarioId = await saveScenario({ title, description, data: payload });
      if (scenarioId) {
        setActiveScenarioId(scenarioId);
      }
    },
    [buildWorkspacePayload, saveScenario]
  );

  const handleLoadScenario = React.useCallback(
    (scenarioId: string | null) => {
      if (scenarioId === null) {
        // Load current model from localStorage
        try {
          const savedData = localStorage.getItem('bmc_current_model_data');
          if (savedData) {
            const parsed = JSON.parse(savedData);
            if (isEditMode && hasUnsavedChanges) {
              const confirmDiscard = window.confirm(
                'You have unsaved changes. Loading current model will discard them. Continue?'
              );
              if (!confirmDiscard) {
                return;
              }
              handleCancelEditMode();
            }
            updateData(parsed);
            setActiveScenarioId(null);
            setCurrentModelId(null);
            setFavoritesDropdownOpen(false);
            return;
          }
        } catch (e) {
          console.error('Failed to load current model:', e);
        }
        return;
      }

      const scenario = visibleScenarios.find((item) => item.id === scenarioId);
      if (!scenario) {
        alert('Scenario is no longer available.');
        return;
      }

      if (isEditMode && hasUnsavedChanges) {
        const confirmDiscard = window.confirm(
          'You have unsaved changes. Loading a scenario will discard them. Continue?'
        );
        if (!confirmDiscard) {
          return;
        }
        handleCancelEditMode();
      }

      updateData({
        params: scenario.data.params,
        customerEngagements: scenario.data.customerEngagements,
        businessPlanData: scenario.data.businessPlanData,
        currency: scenario.data.currency,
        conversionRate: scenario.data.conversionRate,
      });
      setActiveScenarioId(scenario.id);
      setCurrentModelId(scenario.id);
      try {
        localStorage.setItem('bmc_current_model_id', scenario.id);
      } catch (e) {
        console.error('Failed to save current model ID:', e);
      }
      setFavoritesDropdownOpen(false);
    },
    [
      visibleScenarios,
      isEditMode,
      hasUnsavedChanges,
      handleCancelEditMode,
      updateData,
    ]
  );

  const handleShareScenario = React.useCallback(
    async (scenarioId: string, settings: ScenarioShareSettings) => {
      await updateScenarioShare(scenarioId, settings);
    },
    [updateScenarioShare]
  );

  const handleFavoriteScenario = React.useCallback(
    async (scenarioId: string) => {
      const isAlreadyFavorite = Boolean(scenarioFavorites?.[scenarioId]);
      const favoriteCount = Object.keys(scenarioFavorites || {}).length;
      // No limit on favorites
      try {
        await favoriteScenario(scenarioId);
      } catch (error) {
        if (
          error instanceof Error &&
          false // No longer checking for favorite limit
        ) {
          alert(`Favorite limit reached. Please remove a favorite before adding another.`);
        } else {
          console.error('Failed to favorite scenario', error);
          alert('Unable to favorite this scenario right now. Please try again.');
        }
      }
    },
    [favoriteScenario, scenarioFavorites]
  );

  const handleUnfavoriteScenario = React.useCallback(
    async (scenarioId: string) => {
      await removeScenarioFavorite(scenarioId);
    },
    [removeScenarioFavorite]
  );

  const handleRenameFavoriteScenario = React.useCallback(
    async (scenarioId: string, alias: string) => {
      await renameScenarioFavorite(scenarioId, alias);
    },
    [renameScenarioFavorite]
  );

  const handleRenameFavoritePrompt = React.useCallback(
    async (scenarioId: string, currentAlias: string) => {
      const nextAlias =
        window.prompt('Set a nickname for this favorite', currentAlias) ?? '';
      if (nextAlias.trim().length === 0) return;
      await handleRenameFavoriteScenario(scenarioId, nextAlias.trim());
    },
    [handleRenameFavoriteScenario]
  );
  
  React.useEffect(() => {
    if (!workingParams || !workingCustomerEngagements) return;

    const calculateProjections = () => {
        const data: ProjectionDataPoint[] = [];
        let cumulativeRevenue = 0;
        let cumulativeCosts = 0;
        
        const monthlyInfraCost = workingParams.annualInfraCost / 12;
        const monthlyTravelCost = workingParams.annualTravelBudget / 12;
        const monthlyProductDesignCost = workingParams.annualProductDesignCost / 12;
        const monthlyLegalCost = workingParams.annualLegalCost / 12;
        const monthlyAdminCost = workingParams.annualAdminCost / 12;
        
        const subscribedCustomers = new Set<string>();

        for (let month = 1; month <= workingParams.projectionMonths; month++) {
            const currentYear = PROJECTION_START_YEAR + Math.floor((month - 1) / 12);
            const currentMonthInYear = ((month - 1) % 12) + 1;

            // DYNAMIC SALARY CALCULATION
            const activeSalaries = workingParams.detailedSalaries.filter(s => {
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
            
            workingCustomerEngagements.forEach(eng => {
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
  }, [workingParams, workingCustomerEngagements]);
  
  const formatCurrency = React.useCallback((value: number, options: Intl.NumberFormatOptions = {}) => {
    const rate = workingCurrency === 'INR' ? workingConversionRate : 1;
    const code = workingCurrency === 'INR' ? 'INR' : 'USD';
    const finalValue = value * rate;

    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: code,
      notation: 'compact',
      maximumFractionDigits: 0,
      ...options,
    }).format(finalValue);
  }, [workingCurrency, workingConversionRate]);

  const kpiData: KpiData | null = React.useMemo(() => {
    if (projectionData.length === 0 || !workingParams || !workingCustomerEngagements) return null;

    const targetAccountList = workingCustomerEngagements.filter(e => e.category === 'Target' || e.category === 'Qualified').length;
    const qualifiedOpportunities = workingCustomerEngagements.filter(e => e.category === 'Qualified').length;
    const pocPilotsEngaged = workingCustomerEngagements.filter(e => e.category === 'Engaged').length;
    const logosAcquired = workingCustomerEngagements.filter(e => e.category === 'Acquired').length;
    
    const customersForAcv = workingCustomerEngagements;
    const totalArrForAcv = customersForAcv.reduce((sum, e) => sum + e.platformSubscription + e.appSubscription, 0);
    const acv = customersForAcv.length > 0 ? totalArrForAcv / customersForAcv.length : 0;

    const years = [2026, 2027, 2028];
    const arrPlatform: YearlyValues = { '2026': 0, '2027': 0, '2028': 0 };
    const arrApps: YearlyValues = { '2026': 0, '2027': 0, '2028': 0 };
    const grossRevenue: YearlyValues = { '2026': 0, '2027': 0, '2028': 0 };
    
    years.forEach(year => {
        const yearKey = String(year) as keyof YearlyValues;
        const activeSubscriptions = workingCustomerEngagements.filter(eng => 
            eng.subscriptionStartDate.year <= year
        );
        arrPlatform[yearKey] = activeSubscriptions.reduce((sum, eng) => sum + eng.platformSubscription, 0);
        arrApps[yearKey] = activeSubscriptions.reduce((sum, eng) => sum + eng.appSubscription, 0);

        let totalYearlyRevenue = 0;
        workingCustomerEngagements.forEach(eng => {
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
  }, [projectionData, workingParams, workingCustomerEngagements]);
  

  const handleKpiClick = (kpiId: string) => {
      if (!workingCustomerEngagements || !kpiData) return;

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
              content = renderCustomerList(workingCustomerEngagements.filter(e => e.category === 'Target' || e.category === 'Qualified'));
              break;
          case 'qualifiedOpportunities':
              title = 'Qualified Opportunities';
              content = renderCustomerList(workingCustomerEngagements.filter(e => e.category === 'Qualified'));
              break;
          case 'pocPilotsEngaged':
              title = 'POCs/Pilots Engaged';
              content = renderCustomerList(workingCustomerEngagements.filter(e => e.category === 'Engaged'));
              break;
          case 'logosAcquired':
              title = 'Logos Acquired';
              content = renderCustomerList(workingCustomerEngagements.filter(e => e.category === 'Acquired'));
              break;
          case 'acv':
              title = 'Annual Contract Value Breakdown';
              content = renderCustomerList(workingCustomerEngagements, eng => eng.platformSubscription + eng.appSubscription, 'ACV');
              break;
          case 'arrPlatform':
              title = 'ARR - Platform Breakdown';
              content = renderYearlyCustomerList(kpiData.arrPlatform, 
                  (year) => workingCustomerEngagements.filter(e => e.subscriptionStartDate.year <= year),
                  (eng) => eng.platformSubscription
              );
              break;
          case 'arrApps':
              title = 'ARR - Apps Breakdown';
              content = renderYearlyCustomerList(kpiData.arrApps, 
                  (year) => workingCustomerEngagements.filter(e => e.subscriptionStartDate.year <= year),
                  (eng) => eng.appSubscription
              );
              break;
          case 'grossRevenue':
              title = 'Gross Revenue Breakdown by Customer';
               content = <RevenueBreakdownChart engagements={workingCustomerEngagements} startYear={PROJECTION_START_YEAR} formatCurrency={formatCurrency} />;
              break;
          case 'annualBurn':
              title = 'Annual Burn Breakdown';
              content = workingParams ? <BurnChart params={workingParams} formatCurrency={formatCurrency} startYear={PROJECTION_START_YEAR} /> : null;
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

  const activeParams = isEditMode && draftData ? draftData.params : params;
  const activeCustomerEngagements = isEditMode && draftData ? draftData.customerEngagements : customerEngagements;
  const activeBusinessPlanData = isEditMode && draftData ? draftData.businessPlanData : businessPlanData;
  const activeCurrency = isEditMode && draftData ? draftData.currency : currency;
  const activeConversionRate = isEditMode && draftData ? draftData.conversionRate : conversionRate;

  const controlsPanel = (
    <ControlsPanel 
        params={activeParams} 
        isSticky={isLargeScreen && isSplitViewEnabled}
        panelWidth={panelWidth}
        onParamChange={handleParamChange} 
        onSalariesButtonClick={handleOpenSalaryModal}
        currency={activeCurrency}
        setCurrency={handleCurrencyChange}
        conversionRate={activeConversionRate}
        setConversionRate={handleConversionRateChange}
        formatCurrency={formatCurrency}
        projectionData={projectionData}
        kpiData={kpiData}
        customerEngagements={activeCustomerEngagements}
        onOpenTimelineDetailModal={handleOpenTimelineDetailModal}
        onAddCustomerClick={() => handleOpenEngagementModal()}
        onClearEngagementsClick={handleRequestClearEngagements}
        onViewEngagementsClick={handleOpenEngagementListModal}
        startYear={PROJECTION_START_YEAR}
        isEditMode={isEditMode}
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
        onResetToFactoryClick={handleResetToFactory}
        workspaceId={workspaceId}
        isConnected={isConnected}
        onShareWorkspace={handleShareWorkspace}
        onNewWorkspace={handleNewWorkspace}
        userEmail={user?.email}
        onSignOut={signOut}
        onOpenScenarioPlanning={() => setScenarioModalOpen(true)}
        onLoadJsonModelClick={handleLoadJsonModelClick}
        onExportPdfClick={handleExportPdfClick}
      />
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleJsonFileChange}
        style={{ display: 'none' }}
        accept=".json"
      />
      <div className="sticky top-[64px] z-10 bg-slate-50/80 dark:bg-slate-900/80 backdrop-blur-sm border-b border-slate-200 dark:border-slate-800 print-hide">
        <div className="max-w-screen-xl mx-auto flex justify-between items-center py-3 px-4 sm:px-6 lg:px-8">
            <div className="flex items-center space-x-4">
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
            <div className="flex items-center space-x-3">
                <div className="relative" ref={favoritesDropdownRef}>
                    <button
                        type="button"
                        onClick={() => setFavoritesDropdownOpen(!isFavoritesDropdownOpen)}
                        className="inline-flex items-center justify-center w-10 h-10 rounded-md border border-amber-400/40 bg-amber-500/10 text-amber-300 hover:bg-amber-500/20 transition"
                        title="Favorites"
                    >
                        <StarIcon className="w-5 h-5" />
                    </button>
                    {isFavoritesDropdownOpen && (
                        <div className="absolute right-0 mt-2 w-64 bg-white dark:bg-slate-800 rounded-lg shadow-lg border border-slate-200 dark:border-slate-700 z-50 max-h-96 overflow-y-auto">
                            <div className="py-1">
                                {favoritesDropdownList.length === 0 ? (
                                    <div className="px-4 py-2 text-sm text-slate-500 dark:text-slate-400">
                                        No favorites available
                                    </div>
                                ) : (
                                    favoritesDropdownList.map((item) => (
                                        <button
                                            key={item.id || 'current'}
                                            type="button"
                                            onClick={() => handleLoadScenario(item.id)}
                                            className={`w-full text-left px-4 py-2 text-sm flex items-center gap-2 hover:bg-slate-100 dark:hover:bg-slate-700 ${
                                                (item.id === currentModelId || (item.id === null && !currentModelId))
                                                    ? 'bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600 dark:text-indigo-400'
                                                    : 'text-slate-700 dark:text-slate-300'
                                            }`}
                                        >
                                            {(item.id === currentModelId || (item.id === null && currentModelId === null)) ? (
                                                <CheckIcon className="w-4 h-4 flex-shrink-0" />
                                            ) : (
                                                <span className="w-4 h-4 flex-shrink-0" />
                                            )}
                                            <span className="flex-1 truncate">{item.label}</span>
                                            {item.isFavorite && (
                                                <StarIcon className="w-4 h-4 text-amber-400 flex-shrink-0" />
                                            )}
                                        </button>
                                    ))
                                )}
                            </div>
                        </div>
                    )}
                </div>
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
                <div className="flex items-center space-x-2">
                    {isEditMode ? (
                        <>
                            <span className="hidden sm:inline-flex text-sm font-medium text-indigo-600 dark:text-indigo-400">Edit mode</span>
                            <button
                                onClick={async () => {
                                    if (activeScenarioId) {
                                        // Save: Update current scenario
                                        const payload = buildWorkspacePayload();
                                        if (!payload) {
                                            alert('Model data is not yet available. Please wait for the workspace to finish loading.');
                                            return;
                                        }
                                        try {
                                            const scenario = visibleScenarios.find(s => s.id === activeScenarioId);
                                            if (scenario) {
                                                await updateScenario(scenario.id, scenario.title, scenario.description || '', payload);
                                                handleSaveChanges();
                                            }
                                        } catch (error) {
                                            alert('Failed to save scenario. Please try again.');
                                        }
                                    } else {
                                        // No active scenario, prompt for Save As
                                        const title = window.prompt('Enter a title for this scenario:');
                                        if (!title || !title.trim()) return;
                                        const description = window.prompt('Enter an optional description:') || '';
                                        await handleScenarioSave({ title: title.trim(), description });
                                        handleSaveChanges();
                                    }
                                }}
                                type="button"
                                disabled={!hasUnsavedChanges}
                                className={`inline-flex items-center px-3 py-2 text-sm font-semibold rounded-md shadow-sm ${
                                    hasUnsavedChanges
                                    ? 'bg-indigo-600 text-white hover:bg-indigo-700'
                                    : 'bg-slate-300 dark:bg-slate-700 text-slate-500 dark:text-slate-400 cursor-not-allowed'
                                }`}
                            >
                                Save
                            </button>
                            <button
                                onClick={async () => {
                                    // Save As: Create new scenario
                                    const title = window.prompt('Enter a title for this scenario:');
                                    if (!title || !title.trim()) return;
                                    const description = window.prompt('Enter an optional description:') || '';
                                    await handleScenarioSave({ title: title.trim(), description });
                                    handleSaveChanges();
                                }}
                                type="button"
                                disabled={!hasUnsavedChanges}
                                className={`inline-flex items-center px-3 py-2 text-sm font-semibold rounded-md shadow-sm border ${
                                    hasUnsavedChanges
                                    ? 'bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 border-indigo-600 dark:border-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-900/20'
                                    : 'bg-slate-100 dark:bg-slate-700 text-slate-400 dark:text-slate-500 border-slate-300 dark:border-slate-600 cursor-not-allowed'
                                }`}
                            >
                                Save As
                            </button>
                            <button
                                onClick={handleCancelEditMode}
                                type="button"
                                className="inline-flex items-center px-3 py-2 text-sm font-medium rounded-md border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700"
                            >
                                Cancel
                            </button>
                        </>
                    ) : (
                        <button
                            onClick={handleEnterEditMode}
                            type="button"
                            className="inline-flex items-center justify-center w-10 h-10 rounded-md bg-indigo-600 text-white hover:bg-indigo-700 shadow-sm"
                            title="Enter edit mode"
                        >
                            <PencilIcon className="w-5 h-5" />
                        </button>
                    )}
                </div>
            </div>
        </div>
      </div>
      <main className="p-4 sm:p-6 lg:p-8 space-y-8 print:space-y-4">
        <section
          className={`${activeView === 'canvas' ? 'block' : 'hidden print:block'}`}
          aria-label="Executive summary canvas"
        >
          <BusinessPlanCanvas 
            data={activeBusinessPlanData} 
            onDataChange={handleBusinessPlanChange}
            onSectionChange={handleSectionChange}
            editingSectionId={editingSectionId}
            setEditingSectionId={setEditingSectionId}
            isEditMode={isEditMode}
            onEnterEditMode={handleEnterEditMode}
          />
        </section>
        <section
          className={`${activeView === 'modeler' ? 'block' : 'hidden'} print:block print-break-before`}
          aria-label="Financial model workspace"
        >
          <div className="max-w-screen-xl mx-auto print-no-split -mt-4 sm:-mt-6 lg:-mt-8 print:mt-0">
            {(isLargeScreen && isSplitViewEnabled) ? (
              <div className="flex print:block">
                 {!isPanelCollapsed && (
                  <div style={{ width: `${panelWidth}px` }} className="print:hidden print-hide-controls">
                      {controlsPanel}
                   </div>
                 )}
                 <div
                      onMouseDown={handleMouseDown}
                      className="group w-2.5 flex-shrink-0 cursor-col-resize flex items-center justify-center print:hidden"
                  >
                      <button
                          onClick={() => setIsPanelCollapsed(!isPanelCollapsed)}
                          className="w-5 h-8 bg-slate-200 dark:bg-slate-700 text-slate-500 dark:text-slate-400 rounded-sm hover:bg-indigo-100 dark:hover:bg-indigo-900/50 flex items-center justify-center transition-opacity opacity-0 group-hover:opacity-100"
                          aria-label={isPanelCollapsed ? "Show Controls" : "Hide Controls"}
                      >
                         <ChevronLeftIcon className={`w-4 h-4 transition-transform ${isPanelCollapsed ? 'rotate-180' : ''}`} />
                      </button>
                  </div>
                <div className="flex-grow print:w-full print-show-dashboard">
                  {dashboardPanel}
                </div>
              </div>
            ) : (
              <div className="space-y-8">
                <div className="print-hide-controls">{controlsPanel}</div>
                <div className="print-show-dashboard">{dashboardPanel}</div>
              </div>
            )}
          </div>
        </section>
      </main>
      <SalaryModal
        isOpen={isSalaryModalOpen}
        onClose={() => setSalaryModalOpen(false)}
        initialSalaries={activeParams.detailedSalaries}
        onSave={handleSalariesChange}
        currency={activeCurrency}
        conversionRate={activeConversionRate}
      />
      <EngagementModal 
        isOpen={engagementModalState.isOpen}
        onClose={handleCloseEngagementModal}
        onSave={handleSaveEngagement}
        selectedDate={engagementModalState.selectedDate}
        engagementToEdit={editingEngagement}
        currency={activeCurrency}
        conversionRate={activeConversionRate}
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
        engagements={activeCustomerEngagements}
        onEdit={handleEditEngagement}
        onDelete={handleOpenDeleteConfirm}
        formatCurrency={formatCurrency}
        onAddCustomer={handleAddFromList}
      />
      <TimelineDetailModal
        isOpen={timelineDetailModalState.isOpen}
        onClose={handleCloseTimelineDetailModal}
        date={timelineDetailModalState.date}
        engagements={activeCustomerEngagements}
        formatCurrency={formatCurrency}
        startYear={PROJECTION_START_YEAR}
        numYears={activeParams.projectionMonths / 12}
      />
      <KpiDetailModal
        isOpen={kpiModalState.isOpen}
        onClose={() => setKpiModalState({ isOpen: false, title: '', content: null })}
        title={kpiModalState.title}
      >
        {kpiModalState.content}
      </KpiDetailModal>
      <ScenarioPlanningModal
        isOpen={isScenarioModalOpen}
        onClose={() => setScenarioModalOpen(false)}
        scenarios={visibleScenarios}
        ownedScenarioIds={ownedScenarioIds}
        favoriteMap={scenarioFavorites}
        allowedEmails={allowedScenarioUsers}
        activeScenarioId={activeScenarioId}
        isSavingScenario={isScenarioSaving}
        onSaveScenario={handleScenarioSave}
        onLoadScenario={handleLoadScenario}
        onShareScenario={handleShareScenario}
        onFavoriteScenario={handleFavoriteScenario}
        onUnfavoriteScenario={handleUnfavoriteScenario}
        onRenameFavorite={handleRenameFavoriteScenario}
        onEditScenario={async (scenarioId, title, description) => {
          await updateScenario(scenarioId, title, description);
        }}
        onDeleteScenario={async (scenarioId) => {
          await deleteScenario(scenarioId);
        }}
        onDownloadScenario={(scenarioId) => {
          const scenario = visibleScenarios.find(s => s.id === scenarioId);
          if (!scenario) return;
          const jsonData = JSON.stringify(scenario.data, null, 2);
          const blob = new Blob([jsonData], { type: 'application/json' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `${scenario.title.replace(/[^a-z0-9]/gi, '_')}.json`;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          URL.revokeObjectURL(url);
        }}
      />
    </div>
  );
};

export default App;