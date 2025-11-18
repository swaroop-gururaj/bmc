import { useState, useEffect } from 'react';
import { 
  User, 
  signInWithPopup, 
  signOut as firebaseSignOut,
  onAuthStateChanged 
} from 'firebase/auth';
import { auth, googleProvider } from '../firebase';
import { isUserAllowed } from '../config/allowedUsers';

interface AuthState {
  user: User | null;
  loading: boolean;
  error: string | null;
}

interface UseAuthReturn extends AuthState {
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
}

/**
 * Custom hook for Firebase Authentication with Google Workspace SSO
 * Manages authentication state and provides sign in/out functions
 */
export const useAuth = (): UseAuthReturn => {
  const [authState, setAuthState] = useState<AuthState>({
    user: null,
    loading: true,
    error: null,
  });

  useEffect(() => {
    // Subscribe to auth state changes
    const unsubscribe = onAuthStateChanged(
      auth,
      (user) => {
        // Check if user is allowed (if restrictions are configured)
        if (user && !isUserAllowed(user.email)) {
          // User is authenticated but not allowed - sign them out
          firebaseSignOut(auth);
          setAuthState({
            user: null,
            loading: false,
            error: 'Access denied. Your email address is not authorized to use this application.',
          });
          return;
        }

        setAuthState({
          user,
          loading: false,
          error: null,
        });
      },
      (error) => {
        console.error('Auth state change error:', error);
        setAuthState({
          user: null,
          loading: false,
          error: error.message,
        });
      }
    );

    // Cleanup subscription
    return () => unsubscribe();
  }, []);

  /**
   * Sign in with Google
   */
  const signInWithGoogle = async (): Promise<void> => {
    try {
      setAuthState(prev => ({ ...prev, error: null }));
      const result = await signInWithPopup(auth, googleProvider);
      
      // Check if user is allowed after successful sign-in
      if (result.user && !isUserAllowed(result.user.email)) {
        // Sign out immediately if not allowed
        await firebaseSignOut(auth);
        const domain = result.user.email?.split('@')[1];
        setAuthState({
          user: null,
          loading: false,
          error: `Access denied. Your email address (${result.user.email}) is not authorized. Please contact an administrator for access.`,
        });
        throw new Error('Access denied');
      }
      
      // Auth state will be updated automatically via onAuthStateChanged
    } catch (error) {
      if (error instanceof Error && error.message === 'Access denied') {
        // Already handled above
        return;
      }
      const errorMessage = error instanceof Error ? error.message : 'Failed to sign in';
      console.error('Sign in error:', errorMessage);
      setAuthState(prev => ({
        ...prev,
        error: errorMessage,
      }));
      throw error;
    }
  };

  /**
   * Sign out current user
   */
  const signOut = async (): Promise<void> => {
    try {
      setAuthState(prev => ({ ...prev, error: null }));
      await firebaseSignOut(auth);
      // Auth state will be updated automatically via onAuthStateChanged
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to sign out';
      console.error('Sign out error:', errorMessage);
      setAuthState(prev => ({
        ...prev,
        error: errorMessage,
      }));
      throw error;
    }
  };

  return {
    ...authState,
    signInWithGoogle,
    signOut,
  };
};

