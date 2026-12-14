import { api } from './api';
import { WALLET_ENABLED } from '@/lib/features';

// ── In-app notifications (Phase A) ─────────────────────────────────────────────────
// Backed by GET /notifications (paginated; meta carries the GLOBAL unreadCount on
// every page, so the badge never needs a separate endpoint), PATCH /:id/read and
// PATCH /read-all. Realtime arrivals ride the socket 'notification' event
// (SocketManager) — same shape as a row here, always with a real DB id.
//
// Every call pins realm: 'user' — SocketManager mounts in the ROOT layout, so these
// fire on staff-portal pathnames too; without the pin they'd run as the portal's realm.

export type NotificationType =
  | 'NEW_MESSAGE'
  | 'PRICE_DROP'
  | 'LISTING_APPROVED'
  | 'LISTING_REJECTED'
  | 'LISTING_CTA'
  | 'WALLET_TOPUP'
  | 'SYSTEM';

export interface AppNotification {
  id: string;
  type: NotificationType;
  title: string;
  content: string;
  isRead: boolean;
  metadata?: {
    listingId?: string;
    conversationId?: string;
    senderId?: string;
  } | null;
  createdAt: string;
}

export interface NotificationsMeta {
  total: number;
  unreadCount: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

interface NotificationsEnvelope {
  success: boolean;
  data: AppNotification[];
  meta: NotificationsMeta;
}

export const notificationsService = {
  /** Paginated list; meta.unreadCount is the global unread total regardless of filters. */
  getNotifications: async (page = 1, limit = 20, unread?: boolean): Promise<{ items: AppNotification[]; meta: NotificationsMeta }> => {
    const qs = new URLSearchParams({ page: String(page), limit: String(limit) });
    if (unread !== undefined) qs.set('unread', String(unread));
    const res = await api.get<NotificationsEnvelope>(`/notifications?${qs.toString()}`, { realm: 'user' });
    const items = res.data ?? [];
    // WALLET_ENABLED: a top-up notification's TITLE AND BODY are written by the backend
    // («تم شحن محفظتك…»), so gating its deep link is not enough — the row itself would
    // still put the word محفظة on screen for any account with wallet history. Filtered
    // here, at the single chokepoint both the bell and the list read, rather than in
    // each of them. Display-only: the rows still exist server-side, and meta (including
    // unreadCount) is passed through untouched, so nothing is marked read behind the
    // user's back.
    return {
      items: WALLET_ENABLED ? items : items.filter((n) => n.type !== 'WALLET_TOPUP'),
      meta: res.meta,
    };
  },

  /** Cheapest way to read the global unread count (limit=1 page, meta only). */
  getUnreadCount: async (): Promise<number> => {
    const res = await api.get<NotificationsEnvelope>('/notifications?page=1&limit=1', { realm: 'user' });
    return res.meta?.unreadCount ?? 0;
  },

  /** Mark one notification read. 404 (wrong/foreign id) propagates as ApiError. */
  markRead: async (id: string): Promise<void> => {
    await api.patch<unknown>(`/notifications/${id}/read`, {}, { realm: 'user' });
  },

  /** Mark everything read. */
  markAllRead: async (): Promise<void> => {
    await api.patch<unknown>('/notifications/read-all', {}, { realm: 'user' });
  },
};
