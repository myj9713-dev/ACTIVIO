import { create } from 'zustand';

export interface RoomUnreadSummary {
  roomId: string;
  unreadCount: number;
}

interface ChatNotificationState {
  unreadByRoom: Record<string, number>;
  isLoading: boolean;
  setUnreadSummary: (_items: RoomUnreadSummary[]) => void;
  incrementRoomUnread: (_roomId: string, _delta?: number) => void;
  clearRoomUnread: (_roomId: string) => void;
  removeRoomUnread: (_roomId: string) => void;
  setLoading: (_loading: boolean) => void;
  reset: () => void;
}

export const useChatNotificationStore = create<ChatNotificationState>(
  (set) => ({
    unreadByRoom: {},
    isLoading: false,

    setUnreadSummary: (items) =>
      set(() => {
        const next: Record<string, number> = {};
        for (const item of items) {
          if (item.unreadCount > 0) {
            next[item.roomId] = item.unreadCount;
          }
        }
        return { unreadByRoom: next };
      }),

    incrementRoomUnread: (roomId, delta = 1) =>
      set((state) => {
        if (!roomId || delta <= 0) return state;
        const current = state.unreadByRoom[roomId] ?? 0;
        return {
          unreadByRoom: {
            ...state.unreadByRoom,
            [roomId]: current + delta,
          },
        };
      }),

    clearRoomUnread: (roomId) =>
      set((state) => {
        if (!roomId || !(roomId in state.unreadByRoom)) return state;
        const next = { ...state.unreadByRoom };
        delete next[roomId];
        return { unreadByRoom: next };
      }),

    removeRoomUnread: (roomId) =>
      set((state) => {
        if (!roomId || !(roomId in state.unreadByRoom)) return state;
        const next = { ...state.unreadByRoom };
        delete next[roomId];
        return { unreadByRoom: next };
      }),

    setLoading: (isLoading) => set({ isLoading }),

    reset: () => set({ unreadByRoom: {}, isLoading: false }),
  }),
);

export const selectTotalUnreadCount = (state: ChatNotificationState): number =>
  Object.values(state.unreadByRoom).reduce(
    (acc, count) => acc + Math.max(0, count),
    0,
  );

export const selectUnreadBadgeText = (
  state: ChatNotificationState,
): string | null => {
  const total = selectTotalUnreadCount(state);
  if (total <= 0) return null;
  return total > 99 ? '99+' : String(total);
};
