import { useCallback, useEffect, useMemo, useState } from 'react';

export interface RoomUnreadItem {
  roomId: string;
  unreadCount: number;
}

interface UseChatNotificationParams {
  userId: string;
  initialItems?: RoomUnreadItem[];
  fetchUnreadSummary?: (_userId: string) => Promise<RoomUnreadItem[]>;
}

function buildUnreadMap(items: RoomUnreadItem[]): Record<string, number> {
  const map: Record<string, number> = {};
  for (const item of items) {
    if (!item.roomId) continue;
    map[item.roomId] = Math.max(0, item.unreadCount);
  }
  return map;
}

export function useChatNotification({
  userId,
  initialItems = [],
  fetchUnreadSummary,
}: UseChatNotificationParams) {
  const [unreadMap, setUnreadMap] = useState<Record<string, number>>(() =>
    buildUnreadMap(initialItems),
  );

  useEffect(() => {
    if (!userId) {
      setUnreadMap({});
      return;
    }
    setUnreadMap(buildUnreadMap(initialItems));
  }, [userId, initialItems]);

  const replaceUnreadMap = useCallback((items: RoomUnreadItem[]) => {
    setUnreadMap(buildUnreadMap(items));
  }, []);

  const refreshUnreadSummary = useCallback(async () => {
    if (!userId || !fetchUnreadSummary) return;
    const rows = await fetchUnreadSummary(userId);
    setUnreadMap(buildUnreadMap(rows));
  }, [fetchUnreadSummary, userId]);

  useEffect(() => {
    void refreshUnreadSummary();
  }, [refreshUnreadSummary]);

  const incrementRoomUnread = useCallback((roomId: string, delta = 1) => {
    if (!roomId) return;
    setUnreadMap((prev) => ({
      ...prev,
      [roomId]: Math.max(0, (prev[roomId] ?? 0) + delta),
    }));
  }, []);

  const clearRoomUnread = useCallback((roomId: string) => {
    if (!roomId) return;
    setUnreadMap((prev) => {
      if (!(roomId in prev) || prev[roomId] === 0) return prev;
      return { ...prev, [roomId]: 0 };
    });
  }, []);

  const removeRoomUnread = useCallback((roomId: string) => {
    if (!roomId) return;
    setUnreadMap((prev) => {
      if (!(roomId in prev)) return prev;
      const next = { ...prev };
      delete next[roomId];
      return next;
    });
  }, []);

  const totalUnreadCount = useMemo(
    () =>
      Object.values(unreadMap).reduce(
        (sum, count) => sum + Math.max(0, count),
        0,
      ),
    [unreadMap],
  );

  const badgeText = useMemo(() => {
    if (totalUnreadCount <= 0) return null;
    return totalUnreadCount > 99 ? '99+' : String(totalUnreadCount);
  }, [totalUnreadCount]);

  return {
    unreadMap,
    totalUnreadCount,
    badgeText,
    hasUnread: totalUnreadCount > 0,
    replaceUnreadMap,
    refreshUnreadSummary,
    incrementRoomUnread,
    clearRoomUnread,
    removeRoomUnread,
  };
}
