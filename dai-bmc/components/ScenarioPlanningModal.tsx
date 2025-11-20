import * as React from 'react';
import {
  ScenarioFavoriteEntry,
  ScenarioRecord,
  ScenarioShareSettings,
} from '../types';
import { StarIcon, ChevronDownIcon, ArrowDownTrayIcon, ArrowUpTrayIcon, PencilIcon, ShareIcon, TrashIcon } from './icons';

interface ScenarioPlanningModalProps {
  isOpen: boolean;
  onClose: () => void;
  scenarios: ScenarioRecord[];
  ownedScenarioIds: Set<string>;
  favoriteMap: Record<string, ScenarioFavoriteEntry>;
  allowedEmails: string[];
  activeScenarioId: string | null;
  isSavingScenario: boolean;
  onSaveScenario: (payload: { title: string; description: string }) => Promise<void>;
  onLoadScenario: (scenarioId: string) => void;
  onShareScenario: (scenarioId: string, settings: ScenarioShareSettings) => Promise<void>;
  onFavoriteScenario: (scenarioId: string) => Promise<void>;
  onUnfavoriteScenario: (scenarioId: string) => Promise<void>;
  onRenameFavorite: (scenarioId: string, alias: string) => Promise<void>;
  onEditScenario?: (scenarioId: string, title: string, description: string) => Promise<void>;
  onDownloadScenario?: (scenarioId: string) => void;
  onDeleteScenario?: (scenarioId: string) => Promise<void>;
}

const formatDate = (timestamp: number) =>
  new Date(timestamp).toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

interface ShareEditorProps {
  scenario: ScenarioRecord;
  allowedEmails: string[];
  onSave: (settings: ScenarioShareSettings) => Promise<void>;
  onCancel: () => void;
}

const ShareEditor: React.FC<ShareEditorProps> = ({
  scenario,
  allowedEmails,
  onSave,
  onCancel,
}) => {
  const [visibility, setVisibility] = React.useState<ScenarioShareSettings['visibility']>(
    scenario.shareSettings?.visibility || 'private'
  );
  const [selectedUsers, setSelectedUsers] = React.useState<string[]>(
    scenario.shareSettings?.sharedWith || []
  );

  React.useEffect(() => {
    setVisibility(scenario.shareSettings?.visibility || 'private');
    setSelectedUsers(scenario.shareSettings?.sharedWith || []);
  }, [scenario]);

  const toggleUser = (email: string) => {
    const normalized = email.toLowerCase();
    setSelectedUsers((prev) =>
      prev.includes(normalized)
        ? prev.filter((item) => item !== normalized)
        : [...prev, normalized]
    );
  };

  return (
    <div className="mt-4 border-t border-slate-200 pt-4 space-y-3">
      <p className="text-sm font-semibold text-slate-700">Share Settings</p>
      <div className="space-y-2">
        <label className="flex items-center space-x-2 text-sm">
          <input
            type="radio"
            checked={visibility === 'private'}
            onChange={() => setVisibility('private')}
          />
          <span>Private (visible only to you)</span>
        </label>
        <label className="flex items-center space-x-2 text-sm">
          <input
            type="radio"
            checked={visibility === 'all'}
            onChange={() => setVisibility('all')}
          />
          <span>Share with everyone</span>
        </label>
        <label className="flex items-center space-x-2 text-sm">
          <input
            type="radio"
            checked={visibility === 'custom'}
            onChange={() => setVisibility('custom')}
          />
          <span>Share with selected users</span>
        </label>
      </div>
      {visibility === 'custom' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 bg-slate-50 p-3 rounded-md border border-slate-200">
          {allowedEmails.length === 0 && (
            <p className="text-xs text-slate-500">
              No suggested users configured. Please update allowed users list.
            </p>
          )}
          {allowedEmails.map((email) => (
            <label key={email} className="flex items-center text-sm space-x-2">
              <input
                type="checkbox"
                checked={selectedUsers.includes(email.toLowerCase())}
                onChange={() => toggleUser(email)}
              />
              <span>{email}</span>
            </label>
          ))}
        </div>
      )}
      <div className="flex justify-end space-x-2">
        <button
          type="button"
          className="px-3 py-1.5 text-sm rounded-md border border-slate-300 text-slate-600 hover:bg-slate-100"
          onClick={onCancel}
        >
          Cancel
        </button>
        <button
          type="button"
          className="px-4 py-1.5 text-sm rounded-md bg-indigo-600 text-white hover:bg-indigo-700"
          onClick={() =>
            onSave({
              visibility,
              sharedWith: visibility === 'custom' ? selectedUsers : [],
            })
          }
        >
          Save Sharing
        </button>
      </div>
    </div>
  );
};

interface ScenarioCardProps {
  scenario: ScenarioRecord;
  isOwned: boolean;
  isActive: boolean;
  isFavorite: boolean;
  favoriteAlias?: string;
  shareSummary: string;
  isShareOpen: boolean;
  onToggleShare: () => void;
  onLoadScenario: (scenarioId: string) => void;
  onFavoriteScenario: (scenarioId: string) => void;
  onUnfavoriteScenario: (scenarioId: string) => void;
  onRenameFavorite: (scenarioId: string, alias: string) => void;
  shareEditorNode: React.ReactNode;
  onEditScenario?: (scenarioId: string, title: string, description: string) => void;
  onDownloadScenario?: (scenarioId: string) => void;
  onDeleteScenario?: (scenarioId: string) => void;
}

const ScenarioCard: React.FC<ScenarioCardProps> = ({
  scenario,
  isOwned,
  isActive,
  isFavorite,
  favoriteAlias,
  shareSummary,
  isShareOpen,
  onToggleShare,
  onLoadScenario,
  onFavoriteScenario,
  onUnfavoriteScenario,
  onRenameFavorite,
  shareEditorNode,
  onEditScenario,
  onDownloadScenario,
  onDeleteScenario,
}) => {
  const [isCollapsed, setIsCollapsed] = React.useState(true);
  const [isEditing, setIsEditing] = React.useState(false);
  const [editTitle, setEditTitle] = React.useState(scenario.title);
  const [editDescription, setEditDescription] = React.useState(scenario.description || '');

  React.useEffect(() => {
    setEditTitle(scenario.title);
    setEditDescription(scenario.description || '');
  }, [scenario.title, scenario.description]);

  return (
    <div
      className={`border rounded-lg p-4 space-y-3 bg-slate-800 shadow-inner ${
        isActive ? 'border-indigo-400' : 'border-slate-700'
      }`}
    >
      <div
        className="flex items-start justify-between cursor-pointer"
        onClick={() => setIsCollapsed(!isCollapsed)}
      >
        <div className="flex items-center gap-2 flex-1">
          <ChevronDownIcon className={`w-4 h-4 text-slate-400 transition-transform ${isCollapsed ? '' : 'rotate-180'}`} />
          <div className="flex-1">
            <h3 className="text-lg font-semibold text-white">{scenario.title}</h3>
            <p className="text-xs text-slate-400">
              Saved {formatDate(scenario.savedAt)}{' '}
              {scenario.savedByName && <>by {scenario.savedByName}</>}
            </p>
          </div>
        </div>
        <div className="flex items-center space-x-2">
          {isFavorite && <span className="text-amber-300 text-sm">★</span>}
          <span
            className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
              isOwned ? 'bg-indigo-500/20 text-indigo-200' : 'bg-slate-600 text-slate-100'
            }`}
          >
            {isOwned ? 'My model' : 'Shared'}
          </span>
        </div>
      </div>
      {!isCollapsed && (
        <>
          {isEditing && isOwned && onEditScenario ? (
            <div className="space-y-3">
              <input
                type="text"
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                className="w-full rounded-md border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white focus:ring-2 focus:ring-indigo-500"
                placeholder="Scenario title"
              />
              <textarea
                value={editDescription}
                onChange={(e) => setEditDescription(e.target.value)}
                className="w-full rounded-md border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white focus:ring-2 focus:ring-indigo-500"
                placeholder="Optional description"
                rows={3}
              />
              <div className="flex gap-2">
                <button
                  className="px-3 py-1.5 text-sm font-medium rounded-md bg-indigo-600 text-white hover:bg-indigo-500"
                  onClick={() => {
                    onEditScenario(scenario.id, editTitle, editDescription);
                    setIsEditing(false);
                  }}
                >
                  Save
                </button>
                <button
                  className="px-3 py-1.5 text-sm font-medium rounded-md border border-slate-600 text-slate-200 hover:bg-slate-700"
                  onClick={() => {
                    setIsEditing(false);
                    setEditTitle(scenario.title);
                    setEditDescription(scenario.description || '');
                  }}
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <>
              <p className="text-sm text-slate-300">
                {scenario.description || 'No description provided'}
              </p>
              <div className="text-xs text-slate-400">Share: {shareSummary}</div>
            </>
          )}
          <div className="flex flex-wrap gap-2">
            <button
              className="inline-flex items-center justify-center w-9 h-9 rounded-md bg-indigo-600 text-white hover:bg-indigo-500 transition"
              onClick={() => onLoadScenario(scenario.id)}
              title={isActive ? 'Reload' : 'Load'}
            >
              <ArrowUpTrayIcon className="w-4 h-4" />
            </button>
            {isOwned && (
              <button
                className="inline-flex items-center justify-center w-9 h-9 rounded-md border border-slate-600 text-slate-200 hover:bg-slate-700 transition"
                onClick={onToggleShare}
                title={isShareOpen ? 'Close Share' : 'Share'}
              >
                <ShareIcon className="w-4 h-4" />
              </button>
            )}
            {onDownloadScenario && (
              <button
                className="inline-flex items-center justify-center w-9 h-9 rounded-md border border-slate-600 text-slate-200 hover:bg-slate-700 transition"
                onClick={() => onDownloadScenario(scenario.id)}
                title="Download JSON"
              >
                <ArrowDownTrayIcon className="w-4 h-4" />
              </button>
            )}
            <button
              className={`inline-flex items-center justify-center w-9 h-9 rounded-md border transition ${
                isFavorite
                  ? 'border-amber-400 text-amber-200 bg-amber-500/10 hover:bg-amber-500/20'
                  : 'border-slate-600 text-slate-200 hover:bg-slate-700'
              }`}
              onClick={() =>
                isFavorite
                  ? onUnfavoriteScenario(scenario.id)
                  : onFavoriteScenario(scenario.id)
              }
              title={isFavorite ? 'Unfavorite' : 'Add to Favorites'}
            >
              <StarIcon className={`w-4 h-4 ${isFavorite ? 'fill-current' : ''}`} />
            </button>
            {isOwned && onEditScenario && (
              <button
                className="inline-flex items-center justify-center w-9 h-9 rounded-md border border-slate-600 text-slate-200 hover:bg-slate-700 transition"
                onClick={() => setIsEditing(!isEditing)}
                title="Edit scenario"
              >
                <PencilIcon className="w-4 h-4" />
              </button>
            )}
            {isOwned && onDeleteScenario && (
              <button
                className="inline-flex items-center justify-center w-9 h-9 rounded-md border border-red-600 text-red-400 hover:bg-red-600/20 transition"
                onClick={() => {
                  if (window.confirm(`Are you sure you want to delete "${scenario.title}"? This action cannot be undone.`)) {
                    onDeleteScenario(scenario.id);
                  }
                }}
                title="Delete scenario"
              >
                <TrashIcon className="w-4 h-4" />
              </button>
            )}
          </div>
          {isShareOpen && shareEditorNode}
        </>
      )}
    </div>
  );
};

const ScenarioPlanningModal: React.FC<ScenarioPlanningModalProps> = ({
  isOpen,
  onClose,
  scenarios,
  ownedScenarioIds,
  favoriteMap,
  allowedEmails,
  activeScenarioId,
  isSavingScenario,
  onSaveScenario,
  onLoadScenario,
  onShareScenario,
  onFavoriteScenario,
  onUnfavoriteScenario,
  onRenameFavorite,
  onEditScenario,
  onDownloadScenario,
  onDeleteScenario,
}) => {
  const [shareEditorScenarioId, setShareEditorScenarioId] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!isOpen) {
      setShareEditorScenarioId(null);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const ownedScenarios = scenarios.filter((scenario) =>
    ownedScenarioIds.has(scenario.id)
  );
  const sharedScenarios = scenarios.filter(
    (scenario) => !ownedScenarioIds.has(scenario.id)
  );

  const favoriteEntries = Object.entries(favoriteMap)
    .map(([scenarioId, entry]) => {
      const scenario = scenarios.find((s) => s.id === scenarioId);
      return scenario ? { scenario, entry } : null;
    })
    .filter(Boolean)
    .sort((a, b) => b.entry.createdAt - a.entry.createdAt) as { scenario: ScenarioRecord; entry: ScenarioFavoriteEntry }[];

  const handleRenameFavorite = async (scenarioId: string, currentAlias: string) => {
    const nextAlias =
      window.prompt('Set a nickname for this favorite', currentAlias) ?? '';
    if (nextAlias.trim().length === 0) return;
    await onRenameFavorite(scenarioId, nextAlias.trim());
  };

  const renderShareSummary = (scenario: ScenarioRecord) => {
    const visibility = scenario.shareSettings?.visibility || 'private';
    if (visibility === 'all') {
      return 'Shared with everyone';
    }
    if (visibility === 'custom') {
      const sharedWith = scenario.shareSettings?.sharedWith || [];
      if (sharedWith.length === 0) {
        return 'Custom share (no recipients yet)';
      }
      return `Shared with ${sharedWith.length} ${sharedWith.length === 1 ? 'user' : 'users'}`;
    }
    return 'Private';
  };

  return (
    <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
      <div className="bg-slate-900 text-slate-100 max-w-4xl w-full rounded-2xl shadow-2xl border border-slate-700 max-h-[95vh] overflow-y-auto">
        <div className="flex items-center justify-between px-6 py-5 border-b border-slate-800">
          <div className="space-y-1">
            <p className="text-xs uppercase tracking-widest text-slate-400">Scenario planning</p>
            <h2 className="text-2xl font-semibold text-white">
              Organize and Share Models
            </h2>
          </div>
          <button
            className="text-slate-400 hover:text-white"
            aria-label="Close scenario planning"
            onClick={onClose}
          >
            ✕
          </button>
        </div>
        <div className="p-6 space-y-8">
              <section className="space-y-3">
                <h3 className="text-lg font-semibold text-white flex items-center space-x-2">
                  <StarIcon className="w-4 h-4 text-amber-400" />
                  <span>Favorites</span>
                </h3>
                <p className="text-xs text-slate-400">
                  Pin favorites for instant access across the app.
                </p>
                {favoriteEntries.length === 0 ? (
                  <p className="text-sm text-slate-400">
                    No favorites yet. Mark any model as a favorite to see it here.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {favoriteEntries.map(({ scenario, entry }) => (
                      <div
                        key={scenario.id}
                        className="flex items-center justify-between border border-amber-500/40 rounded-lg px-3 py-2 bg-amber-500/10"
                      >
                        <div>
                          <p className="text-sm font-semibold text-amber-200">
                            {entry.alias}
                          </p>
                          <p className="text-xs text-amber-300">{scenario.title}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            className="inline-flex items-center justify-center w-8 h-8 rounded-md bg-amber-500 text-slate-900 hover:bg-amber-400 transition"
                            onClick={() => onLoadScenario(scenario.id)}
                            title="Load scenario"
                          >
                            <ArrowUpTrayIcon className="w-4 h-4" />
                          </button>
                          <button
                            className="inline-flex items-center justify-center w-8 h-8 rounded-md border border-amber-400 text-amber-200 hover:bg-amber-500/20 transition"
                            onClick={() => onUnfavoriteScenario(scenario.id)}
                            title="Remove from favorites"
                          >
                            <StarIcon className="w-4 h-4 fill-current" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              <section className="space-y-4">
                <h3 className="text-lg font-semibold text-white">My models</h3>
                {ownedScenarios.length === 0 ? (
                  <p className="text-sm text-slate-400">No personal models saved yet.</p>
                ) : (
                  <div className="space-y-3">
                    {ownedScenarios.map((scenario) => {
                      const isFavorite = Boolean(favoriteMap[scenario.id]);
                      const favoriteAlias = favoriteMap[scenario.id]?.alias;
                      const isActive = activeScenarioId === scenario.id;
                      const isShareOpen = shareEditorScenarioId === scenario.id;
                      return (
                        <ScenarioCard
                          key={scenario.id}
                          scenario={scenario}
                          isOwned
                          isActive={isActive}
                          isFavorite={isFavorite}
                          favoriteAlias={favoriteAlias}
                          shareSummary={renderShareSummary(scenario)}
                          isShareOpen={isShareOpen}
                          onToggleShare={() =>
                            setShareEditorScenarioId((prev) =>
                              prev === scenario.id ? null : scenario.id
                            )
                          }
                          onLoadScenario={onLoadScenario}
                          onFavoriteScenario={onFavoriteScenario}
                          onUnfavoriteScenario={onUnfavoriteScenario}
                          onRenameFavorite={handleRenameFavorite}
                          onEditScenario={onEditScenario}
                          onDownloadScenario={onDownloadScenario}
                          onDeleteScenario={onDeleteScenario}
                            shareEditorNode={
                              isShareOpen ? (
                                <ShareEditor
                                  scenario={scenario}
                                  allowedEmails={allowedEmails}
                                  onCancel={() => setShareEditorScenarioId(null)}
                                  onSave={async (settings) => {
                                    await onShareScenario(scenario.id, settings);
                                    setShareEditorScenarioId(null);
                                  }}
                                />
                              ) : null
                            }
                        />
                      );
                    })}
                  </div>
                )}
              </section>

              <section className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-semibold text-white">Shared with me</h3>
                  {sharedScenarios.length > 0 && (
                    <span className="text-xs text-slate-400">
                      {sharedScenarios.length}{' '}
                      {sharedScenarios.length === 1 ? 'model' : 'models'}
                    </span>
                  )}
                </div>
                {sharedScenarios.length === 0 ? (
                  <p className="text-sm text-slate-400">No shared scenarios available.</p>
                ) : (
                  <div className="space-y-3">
                    {sharedScenarios.map((scenario) => {
                      const isFavorite = Boolean(favoriteMap[scenario.id]);
                      const favoriteAlias = favoriteMap[scenario.id]?.alias;
                      const isActive = activeScenarioId === scenario.id;
                      const isShareOpen = shareEditorScenarioId === scenario.id;
                      return (
                        <ScenarioCard
                          key={scenario.id}
                          scenario={scenario}
                          isOwned={false}
                          isActive={isActive}
                          isFavorite={isFavorite}
                          favoriteAlias={favoriteAlias}
                          shareSummary={renderShareSummary(scenario)}
                          isShareOpen={isShareOpen}
                          onToggleShare={() =>
                            setShareEditorScenarioId((prev) =>
                              prev === scenario.id ? null : scenario.id
                            )
                          }
                          onLoadScenario={onLoadScenario}
                          onFavoriteScenario={onFavoriteScenario}
                          onUnfavoriteScenario={onUnfavoriteScenario}
                          onRenameFavorite={handleRenameFavorite}
                          onDeleteScenario={onDeleteScenario}
                          shareEditorNode={
                            isShareOpen ? (
                              <ShareEditor
                                scenario={scenario}
                                allowedEmails={allowedEmails}
                                onCancel={() => setShareEditorScenarioId(null)}
                                onSave={async (settings) => {
                                  await onShareScenario(scenario.id, settings);
                                  setShareEditorScenarioId(null);
                                }}
                              />
                            ) : null
                          }
                        />
                      );
                    })}
                  </div>
                )}
              </section>
        </div>
      </div>
    </div>
  );
};

export default ScenarioPlanningModal;

