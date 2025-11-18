import { useEffect, useCallback, useRef, useState } from 'react';
import { ref, onValue, set, get, off } from 'firebase/database';
import { db } from '../firebase';
import { FinancialParams, CustomerEngagement, BusinessPlanState } from '../types';

/**
 * Generate a unique workspace ID
 */
const generateWorkspaceId = (): string => {
  return `ws_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`;
};

interface FirebaseData {
  params: FinancialParams | null;
  customerEngagements: CustomerEngagement[] | null;
  businessPlanData: BusinessPlanState | null;
  currency: 'USD' | 'INR';
  conversionRate: number;
}

interface UseFirebaseSyncReturn extends FirebaseData {
  updateData: (data: Partial<FirebaseData>) => void;
  isLoading: boolean;
  error: string | null;
  workspaceId: string;
  isConnected: boolean;
}

/**
 * Custom hook to sync financial model data with Firebase Realtime Database
 * Provides real-time synchronization across multiple instances
 * 
 * @param defaultData - Default data to use when creating a new workspace
 * @returns Firebase data state and update function
 */
export const useFirebaseSync = (
  defaultData: FirebaseData | null
): UseFirebaseSyncReturn => {
  const [data, setData] = useState<FirebaseData>({
    params: null,
    customerEngagements: null,
    businessPlanData: null,
    currency: 'USD',
    conversionRate: 89,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  
  // Get or create workspace ID from URL
  const getWorkspaceId = useCallback((): string => {
    const params = new URLSearchParams(window.location.search);
    let workspaceId = params.get('workspace');
    
    if (!workspaceId) {
      // Check localStorage for existing workspace
      const savedWorkspaceId = localStorage.getItem('workspaceId');
      if (savedWorkspaceId) {
        workspaceId = savedWorkspaceId;
      } else {
        // Generate new workspace ID
        workspaceId = generateWorkspaceId();
        localStorage.setItem('workspaceId', workspaceId);
      }
      
      // Update URL without reload
      const newUrl = new URL(window.location.href);
      newUrl.searchParams.set('workspace', workspaceId);
      window.history.replaceState({}, '', newUrl.toString());
    } else {
      // Save to localStorage
      localStorage.setItem('workspaceId', workspaceId);
    }
    
    return workspaceId;
  }, []);

  const workspaceId = useRef(getWorkspaceId()).current;
  const dataRef = ref(db, `workspaces/${workspaceId}`);
  const isInitialized = useRef(false);
  const isMounted = useRef(true);
  
  // Debounce timer for batched updates
  const debounceTimer = useRef<NodeJS.Timeout | null>(null);
  // Pending updates queue
  const pendingUpdates = useRef<Partial<FirebaseData>>({});
  // Local cache to avoid get() calls
  const localCache = useRef<FirebaseData | null>(null);

  /**
   * Optimistically update local state immediately
   * Then sync to Firebase with debouncing
   */
  const updateData = useCallback((updates: Partial<FirebaseData>) => {
    // Optimistically update local state immediately
    setData(prevData => {
      const optimisticData = {
        ...prevData,
        ...updates,
      };
      localCache.current = optimisticData;
      return optimisticData;
    });

    // Merge with pending updates
    pendingUpdates.current = {
      ...pendingUpdates.current,
      ...updates,
    };

    // Clear existing timer
    if (debounceTimer.current) {
      clearTimeout(debounceTimer.current);
    }

    // Debounce Firebase write (300ms after last change)
    debounceTimer.current = setTimeout(async () => {
      try {
        const updatesToSync = { ...pendingUpdates.current };
        pendingUpdates.current = {};

        // Use local cache - it's always up to date because we update it optimistically
        const currentData = localCache.current;
        
        if (!currentData) {
          console.warn('No local cache available, skipping sync');
          return;
        }
        
        const newData = {
          ...currentData,
          ...updatesToSync,
          lastModified: Date.now(),
        };
        
        await set(dataRef, newData);
        
        // Update cache after successful write
        localCache.current = newData as FirebaseData;
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'Unknown error occurred';
        console.error('Error updating Firebase data:', errorMessage);
        setError(errorMessage);
        
        // On error, try to reload from Firebase to recover
        try {
          const snapshot = await get(dataRef);
          if (snapshot.exists()) {
            const firebaseData = snapshot.val();
            localCache.current = {
              params: firebaseData.params || null,
              customerEngagements: firebaseData.customerEngagements || null,
              businessPlanData: firebaseData.businessPlanData || null,
              currency: firebaseData.currency || 'USD',
              conversionRate: firebaseData.conversionRate || 89,
            };
            setData(localCache.current);
          }
        } catch (recoveryError) {
          console.error('Failed to recover from error:', recoveryError);
        }
      }
    }, 300); // 300ms debounce
  }, [dataRef]);

  /**
   * Initialize workspace with default data if it doesn't exist
   */
  const initializeWorkspace = useCallback(async () => {
    if (!defaultData || isInitialized.current) return;
    
    try {
      const snapshot = await get(dataRef);
      
      if (!snapshot.exists()) {
        console.log('Initializing new workspace:', workspaceId);
        const initialData = {
          ...defaultData,
          lastModified: Date.now(),
        };
        await set(dataRef, initialData);
      }
      
      isInitialized.current = true;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to initialize workspace';
      console.error('Error initializing workspace:', errorMessage);
      setError(errorMessage);
    }
  }, [defaultData, dataRef, workspaceId]);

  /**
   * Set up real-time listener for Firebase data
   */
  useEffect(() => {
    isMounted.current = true;
    let unsubscribe: (() => void) | null = null;

    const setupListener = async () => {
      try {
        // Initialize workspace first
        await initializeWorkspace();

        // Set up real-time listener
        unsubscribe = onValue(
          dataRef,
          (snapshot) => {
            if (!isMounted.current) return;

            if (snapshot.exists()) {
              const firebaseData = snapshot.val();
              const newData = {
                params: firebaseData.params || null,
                customerEngagements: firebaseData.customerEngagements || null,
                businessPlanData: firebaseData.businessPlanData || null,
                currency: firebaseData.currency || 'USD',
                conversionRate: firebaseData.conversionRate || 89,
              };
              
              // Only update if data actually changed (avoid overwriting optimistic updates)
              // Check if local cache differs from Firebase
              const cacheStr = localCache.current ? JSON.stringify(localCache.current) : '';
              const newDataStr = JSON.stringify(newData);
              
              if (!localCache.current || cacheStr !== newDataStr) {
                // If we have pending updates that haven't been written yet, be careful
                // Check if this Firebase update might overwrite our pending changes
                if (Object.keys(pendingUpdates.current).length > 0) {
                  // Merge: apply Firebase updates but preserve our pending local changes
                  const mergedData = {
                    ...newData,
                    ...pendingUpdates.current,
                  };
                  setData(mergedData);
                  localCache.current = mergedData;
                } else {
                  // No pending updates, safe to apply Firebase data directly
                  setData(newData);
                  localCache.current = newData;
                }
              }
              
              setIsConnected(true);
              setError(null);
            } else if (defaultData) {
              // If no data exists, set default data
              setData(defaultData);
              localCache.current = defaultData;
            }
            
            setIsLoading(false);
          },
          (error) => {
            if (!isMounted.current) return;
            
            console.error('Firebase listener error:', error);
            setError(error.message);
            setIsLoading(false);
            setIsConnected(false);
          }
        );
      } catch (err) {
        if (!isMounted.current) return;
        
        const errorMessage = err instanceof Error ? err.message : 'Failed to setup Firebase listener';
        console.error('Setup error:', errorMessage);
        setError(errorMessage);
        setIsLoading(false);
      }
    };

    setupListener();

    // Cleanup function
    return () => {
      isMounted.current = false;
      if (debounceTimer.current) {
        clearTimeout(debounceTimer.current);
      }
      if (unsubscribe) {
        off(dataRef);
      }
    };
  }, [dataRef, initializeWorkspace, defaultData]);

  return {
    ...data,
    updateData,
    isLoading,
    error,
    workspaceId,
    isConnected,
  };
};

/**
 * Helper function to create a shareable workspace link
 */
export const getShareableLink = (workspaceId: string): string => {
  const url = new URL(window.location.href);
  url.searchParams.set('workspace', workspaceId);
  return url.toString();
};

/**
 * Helper function to create a new workspace and navigate to it
 */
export const createNewWorkspace = (): void => {
  localStorage.removeItem('workspaceId');
  const url = new URL(window.location.href);
  url.searchParams.delete('workspace');
  window.location.href = url.toString();
};

