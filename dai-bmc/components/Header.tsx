
import * as React from 'react';
import { AppLogo } from '../config';
import { Bars3Icon } from './icons';

interface HeaderProps {
    isMenuOpen: boolean;
    setMenuOpen: (isOpen: boolean) => void;
    onResetToFactoryClick: () => void;
    workspaceId?: string;
    isConnected?: boolean;
    onShareWorkspace?: () => void;
    onNewWorkspace?: () => void;
    userEmail?: string | null;
    onSignOut?: () => void;
    onOpenScenarioPlanning?: () => void;
    onLoadJsonModelClick?: () => void;
    onExportPdfClick?: () => void;
}

const Header: React.FC<HeaderProps> = ({ 
  isMenuOpen, 
  setMenuOpen, 
  onResetToFactoryClick,
  workspaceId,
  isConnected,
  onShareWorkspace,
  onNewWorkspace,
  userEmail,
  onSignOut,
  onOpenScenarioPlanning,
  onLoadJsonModelClick,
  onExportPdfClick,
}) => {
  const menuRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [setMenuOpen]);

  return (
    <header className="bg-white dark:bg-slate-800/50 shadow-md backdrop-blur-sm sticky top-0 z-20">
      <div className="max-w-screen-xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center space-x-3">
            <AppLogo className="h-8 w-8" />
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
              democritus-ai | business model canvas
            </h1>
          </div>
          <div className="flex items-center space-x-4">
            <p className="text-sm text-slate-500 dark:text-slate-400 hidden md:block">atomic data to universal insights</p>
            <div className="relative" ref={menuRef}>
                <button 
                    onClick={() => setMenuOpen(!isMenuOpen)}
                    className="p-2 rounded-md hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-500 dark:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    aria-label="Open model management menu"
                >
                    <Bars3Icon className="h-6 w-6" />
                </button>
                {isMenuOpen && (
                    <div className="absolute right-0 mt-2 w-64 origin-top-right bg-white dark:bg-slate-800 divide-y divide-slate-100 dark:divide-slate-700 rounded-md shadow-lg ring-1 ring-black ring-opacity-5 focus:outline-none">
                        {userEmail && (
                            <div className="p-1">
                                <p className="px-3 py-2 text-xs font-semibold text-slate-400 uppercase">Signed In</p>
                                <div className="px-3 py-2 text-xs text-slate-600 dark:text-slate-300">
                                    <div className="flex items-center space-x-2">
                                        <svg className="w-4 h-4 text-green-500" fill="currentColor" viewBox="0 0 20 20">
                                            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                                        </svg>
                                        <span className="truncate">{userEmail}</span>
                                    </div>
                                </div>
                            </div>
                        )}
                        {onOpenScenarioPlanning && (
                          <div className="p-1">
                               <p className="px-3 py-2 text-xs font-semibold text-slate-400 uppercase">Scenario Planning</p>
                               <button
                                 onClick={() => {
                                   setMenuOpen(false);
                                   onOpenScenarioPlanning();
                                 }}
                                 className="w-full text-left flex items-center px-3 py-2 text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-md"
                               >
                                 Manage Scenarios
                               </button>
                          </div>
                        )}
                        {(onLoadJsonModelClick || onExportPdfClick) && (
                          <div className="p-1">
                               <p className="px-3 py-2 text-xs font-semibold text-slate-400 uppercase">Utilities</p>
                               {onLoadJsonModelClick && (
                                 <button
                                   onClick={() => {
                                     setMenuOpen(false);
                                     onLoadJsonModelClick();
                                   }}
                                   className="w-full text-left flex items-center px-3 py-2 text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-md"
                                 >
                                   Load JSON Model
                                 </button>
                               )}
                               {onExportPdfClick && (
                                 <button
                                   onClick={() => {
                                     setMenuOpen(false);
                                     onExportPdfClick();
                                   }}
                                   className="w-full text-left flex items-center px-3 py-2 text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-md"
                                 >
                                   Export to PDF
                                 </button>
                               )}
                          </div>
                        )}
                        <div className="p-1">
                             <p className="px-3 py-2 text-xs font-semibold text-slate-400 uppercase">Workspace Data</p>
                             <button onClick={onResetToFactoryClick} className="w-full text-left flex items-center px-3 py-2 text-sm text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/50 rounded-md">
                                Create New Workspace
                            </button>
                        </div>
                        {workspaceId && (
                            <div className="p-1">
                                <p className="px-3 py-2 text-xs font-semibold text-slate-400 uppercase">Workspace</p>
                                <div className="px-3 py-2 text-xs text-slate-600 dark:text-slate-300 break-all">
                                    <span className="font-mono">{workspaceId}</span>
                                    {isConnected && <span className="ml-2 inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200">
                                        Connected
                                    </span>}
                                </div>
                                {onShareWorkspace && (
                                    <button onClick={onShareWorkspace} className="w-full text-left flex items-center px-3 py-2 text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-md">
                                        <svg className="w-4 h-4 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
                                        </svg>
                                        Share Workspace
                                    </button>
                                )}
                                {onNewWorkspace && (
                                    <button onClick={onNewWorkspace} className="w-full text-left flex items-center px-3 py-2 text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-md">
                                        <svg className="w-4 h-4 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                                        </svg>
                                        New Workspace
                                    </button>
                                )}
                            </div>
                        )}
                        {onSignOut && (
                            <div className="p-1">
                                <button onClick={onSignOut} className="w-full text-left flex items-center px-3 py-2 text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-md">
                                    <svg className="w-4 h-4 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                                    </svg>
                                    Sign Out
                                </button>
                            </div>
                        )}
                    </div>
                )}
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;