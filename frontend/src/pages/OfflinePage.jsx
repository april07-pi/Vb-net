import { useEffect, useState } from "react";
import { RefreshCw, Wifi, WifiOff } from "lucide-react";
import { toast } from "sonner";
import { MobileShell } from "@/components/layout/MobileShell";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getOfflineQueue, listDownloadedPacks } from "@/lib/offline";

export const OfflinePage = ({ user, onLogout, onSync }) => {
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [queue, setQueue] = useState(getOfflineQueue());
  const [packs, setPacks] = useState(listDownloadedPacks());

  const refresh = () => {
    setQueue(getOfflineQueue());
    setPacks(listDownloadedPacks());
    setIsOnline(navigator.onLine);
  };

  useEffect(() => {
    const onOnline = () => refresh();
    const onOffline = () => refresh();
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

  const syncNow = async () => {
    if (!isOnline) {
      toast.error("Internet is offline. Sync will run when connection returns.");
      return;
    }
    await onSync();
    refresh();
  };

  return (
    <MobileShell title="Offline Learning" subtitle="Download and sync course progress" user={user} onLogout={onLogout}>
      <Card className="rounded-2xl border-none shadow-sm" data-testid="offline-status-card">
        <CardContent className="flex items-center justify-between p-4">
          <p className="flex items-center gap-2 text-sm font-semibold" data-testid="offline-network-status">
            {isOnline ? <Wifi className="h-4 w-4 text-secondary" /> : <WifiOff className="h-4 w-4 text-primary" />}
            {isOnline ? "You are online" : "You are offline"}
          </p>
          <Button variant="outline" size="sm" onClick={refresh} data-testid="offline-refresh-button">
            <RefreshCw className="mr-1 h-4 w-4" /> Refresh
          </Button>
        </CardContent>
      </Card>

      <Card className="rounded-2xl border-none shadow-sm" data-testid="offline-queue-card">
        <CardHeader>
          <CardTitle className="text-lg">Pending lesson sync</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-sm text-muted-foreground" data-testid="offline-queue-count">
            {queue.length} lesson(s) waiting to sync.
          </p>
          <Button
            onClick={syncNow}
            disabled={!queue.length || !isOnline}
            className="min-h-[44px] w-full rounded-full bg-primary text-white"
            data-testid="offline-sync-now-button"
          >
            Sync now
          </Button>
        </CardContent>
      </Card>

      <Card className="rounded-2xl border-none shadow-sm" data-testid="offline-downloads-card">
        <CardHeader>
          <CardTitle className="text-lg">Downloaded course packs</CardTitle>
        </CardHeader>
        <CardContent data-testid="offline-downloads-list">
          {packs.length ? (
            <ul className="space-y-2">
              {packs.map((pack) => (
                <li key={pack.courseId} className="rounded-xl bg-muted/45 p-3 text-sm" data-testid={`offline-pack-item-${pack.courseId}`}>
                  <p className="font-semibold">{pack.courseId}</p>
                  <p className="text-xs text-muted-foreground" data-testid={`offline-pack-meta-${pack.courseId}`}>
                    {pack.lessonCount} lessons • downloaded {new Date(pack.downloadedAt).toLocaleString()}
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground" data-testid="offline-no-downloads-text">
              No downloaded packs yet. Go to Courses and tap “Download Pack”.
            </p>
          )}
        </CardContent>
      </Card>
    </MobileShell>
  );
};
