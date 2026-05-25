import { useState } from "react";
import { toast } from "sonner";

interface UseGitHubSyncReturn {
  isSyncing: boolean;
  error: string | null;
  syncGitHubData: () => Promise<void>;
}

export function useGitHubSync(): UseGitHubSyncReturn {
  const [isSyncing, setIsSyncing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const syncGitHubData = async () => {
    setIsSyncing(true);
    setError(null);

    try {
      const response = await fetch("/api/github/sync", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
      });

      if (!response.ok) {
        const errorData = await response.json();
        const errorMessage =
          errorData.message ||
          `GitHub sync failed with status ${response.status}`;
        setError(errorMessage);
        toast.error(errorMessage);
        return;
      }

      const data = await response.json();
      setError(null);

      toast.success("GitHub profile synced successfully!", {
        description: `Updated ${data.repoCount || 0} repositories and ${data.stars || 0} stars`,
      });
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : "Failed to sync GitHub data";
      setError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setIsSyncing(false);
    }
  };

  return {
    isSyncing,
    error,
    syncGitHubData,
  };
}
