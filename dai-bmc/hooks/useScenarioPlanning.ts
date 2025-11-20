import { useCallback, useEffect, useState } from 'react';
import { ref, onValue, push, set, update, remove } from 'firebase/database';
import { db } from '../firebase';
import {
  ScenarioFavoriteEntry,
  ScenarioRecord,
  ScenarioShareSettings,
  WorkspaceModelData,
} from '../types';

// No limit on favorites
export const MAX_SCENARIO_FAVORITES = Infinity;

interface UseScenarioPlanningArgs {
  workspaceId: string | null;
  currentUserEmail: string | null | undefined;
  currentUserName?: string | null;
}

interface SaveScenarioInput {
  title: string;
  description: string;
  data: WorkspaceModelData;
}

const sanitizeEmailKey = (email: string) =>
  email.replace(/[.#$/[\]]/g, '_').toLowerCase();

const normalizeEmails = (emails: string[]) =>
  Array.from(
    new Set(
      emails
        .filter(Boolean)
        .map((email) => email.toLowerCase().trim())
        .filter((email) => email.length > 0)
    )
  );

export const useScenarioPlanning = ({
  workspaceId,
  currentUserEmail,
  currentUserName,
}: UseScenarioPlanningArgs) => {
  const [scenarios, setScenarios] = useState<ScenarioRecord[]>([]);
  const [favorites, setFavorites] = useState<Record<string, ScenarioFavoriteEntry>>({});
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!workspaceId) {
      setScenarios([]);
      return;
    }

    const scenariosRef = ref(db, `workspaces/${workspaceId}/scenarios`);
    const unsubscribe = onValue(
      scenariosRef,
      (snapshot) => {
        const value = snapshot.val();
        if (!value) {
          setScenarios([]);
        } else {
          const list: ScenarioRecord[] = Object.values(value);
          list.sort((a, b) => b.savedAt - a.savedAt);
          setScenarios(list);
        }
        setError(null);
      },
      (err) => {
        console.error('Scenario listener error', err);
        setError(err.message);
      }
    );

    return () => {
      unsubscribe();
    };
  }, [workspaceId]);

  useEffect(() => {
    if (!workspaceId || !currentUserEmail) {
      setFavorites({});
      return;
    }

    const safeEmail = sanitizeEmailKey(currentUserEmail);
    const favoritesRef = ref(
      db,
      `workspaces/${workspaceId}/scenarioFavorites/${safeEmail}`
    );

    const unsubscribe = onValue(
      favoritesRef,
      (snapshot) => {
        const value = snapshot.val() || {};
        setFavorites(value);
      },
      (err) => {
        console.error('Favorite listener error', err);
      }
    );

    return () => {
      unsubscribe();
    };
  }, [workspaceId, currentUserEmail]);

  const saveScenario = useCallback(
    async ({ title, description, data }: SaveScenarioInput): Promise<string | null> => {
      if (!workspaceId || !currentUserEmail) return null;
      const scenariosRef = ref(db, `workspaces/${workspaceId}/scenarios`);
      const newScenarioRef = push(scenariosRef);
      const scenarioId = newScenarioRef.key || `scenario_${Date.now()}`;
      const timestamp = Date.now();
      const payload: ScenarioRecord = {
        id: scenarioId,
        title: title.trim(),
        description: description.trim(),
        savedByEmail: currentUserEmail,
        savedByName: currentUserName || currentUserEmail,
        savedAt: timestamp,
        updatedAt: timestamp,
        data,
        shareSettings: {
          visibility: 'private',
          sharedWith: [],
        },
      };

      try {
        setIsSaving(true);
        await set(newScenarioRef, payload);
        return scenarioId;
      } finally {
        setIsSaving(false);
      }
    },
    [workspaceId, currentUserEmail, currentUserName]
  );

  const updateScenarioShare = useCallback(
    async (scenarioId: string, shareSettings: ScenarioShareSettings) => {
      if (!workspaceId) return;
      const normalizedSharedWith =
        shareSettings.visibility === 'custom'
          ? normalizeEmails(shareSettings.sharedWith)
          : [];

      const scenarioRef = ref(db, `workspaces/${workspaceId}/scenarios/${scenarioId}`);
      await update(scenarioRef, {
        shareSettings: {
          visibility: shareSettings.visibility,
          sharedWith: normalizedSharedWith,
        },
        updatedAt: Date.now(),
      });
    },
    [workspaceId]
  );

  const updateScenario = useCallback(
    async (scenarioId: string, title: string, description: string, data?: WorkspaceModelData) => {
      if (!workspaceId) return;
      const scenarioRef = ref(db, `workspaces/${workspaceId}/scenarios/${scenarioId}`);
      const updateData: any = {
        title: title.trim(),
        description: description.trim(),
        updatedAt: Date.now(),
      };
      if (data) {
        updateData.data = data;
      }
      await update(scenarioRef, updateData);
    },
    [workspaceId]
  );

  const favoriteScenario = useCallback(
    async (scenarioId: string, alias?: string) => {
      if (!workspaceId || !currentUserEmail) return;
      const isAlreadyFavorite = Boolean(favorites[scenarioId]);
      const totalFavorites = Object.keys(favorites).length;
      // No limit on favorites
      const safeEmail = sanitizeEmailKey(currentUserEmail);
      const defaultAlias =
        alias?.trim() ||
        scenarios.find((scenario) => scenario.id === scenarioId)?.title ||
        'Scenario';
      const targetRef = ref(
        db,
        `workspaces/${workspaceId}/scenarioFavorites/${safeEmail}/${scenarioId}`
      );
      const entry: ScenarioFavoriteEntry = {
        scenarioId,
        alias: defaultAlias,
        createdAt: Date.now(),
      };
      await set(targetRef, entry);
    },
    [workspaceId, currentUserEmail, scenarios, favorites]
  );

  const renameFavorite = useCallback(
    async (scenarioId: string, alias: string) => {
      if (!workspaceId || !currentUserEmail) return;
      const safeEmail = sanitizeEmailKey(currentUserEmail);
      const targetRef = ref(
        db,
        `workspaces/${workspaceId}/scenarioFavorites/${safeEmail}/${scenarioId}/alias`
      );
      await set(targetRef, alias.trim());
    },
    [workspaceId, currentUserEmail]
  );

  const removeFavorite = useCallback(
    async (scenarioId: string) => {
      if (!workspaceId || !currentUserEmail) return;
      const safeEmail = sanitizeEmailKey(currentUserEmail);
      const targetRef = ref(
        db,
        `workspaces/${workspaceId}/scenarioFavorites/${safeEmail}/${scenarioId}`
      );
      await remove(targetRef);
    },
    [workspaceId, currentUserEmail]
  );

  const deleteScenario = useCallback(
    async (scenarioId: string) => {
      if (!workspaceId) return;
      const scenarioRef = ref(db, `workspaces/${workspaceId}/scenarios/${scenarioId}`);
      await remove(scenarioRef);
    },
    [workspaceId]
  );

  return {
    scenarios,
    favorites,
    isSaving,
    error,
    saveScenario,
    updateScenarioShare,
    updateScenario,
    favoriteScenario,
    renameFavorite,
    removeFavorite,
    deleteScenario,
  };
};

