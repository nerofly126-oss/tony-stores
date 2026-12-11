import { createContext, useContext, useState, type ReactNode } from "react";

export type StoreNotification = { id: number; title: string; description: string; read: boolean };
type NotificationsContextValue = {
  notifications: StoreNotification[];
  unreadCount: number;
  addNotification: (title: string, description: string) => void;
  markAllRead: () => void;
  clearNotifications: () => void;
};

const NotificationsContext = createContext<NotificationsContextValue | null>(null);

export function NotificationsProvider({ children }: { children: ReactNode }) {
  const [notifications, setNotifications] = useState<StoreNotification[]>([]);
  const value: NotificationsContextValue = {
    notifications,
    unreadCount: notifications.filter((notification) => !notification.read).length,
    addNotification: (title, description) => setNotifications((current) => [
      { id: Date.now(), title, description, read: false },
      ...current,
    ].slice(0, 20)),
    markAllRead: () => setNotifications((current) => current.map((notification) => ({ ...notification, read: true }))),
    clearNotifications: () => setNotifications([]),
  };
  return <NotificationsContext.Provider value={value}>{children}</NotificationsContext.Provider>;
}

export function useNotifications() {
  const context = useContext(NotificationsContext);
  if (!context) throw new Error("Notifications must be used inside NotificationsProvider");
  return context;
}
