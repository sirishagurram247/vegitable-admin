
import { useEffect, useState } from "react";
import "./NotificationBell.css";
import adminSocket from "../adminSocket";

const API_URL = "http://localhost:5000";

function normalizeNotification(item) {
  return {
    id: item.id,
    orderId: item.orderId ?? item.order_id,
    orderNumber: item.orderNumber ?? item.order_number,
    title: item.title || "New Order Received",
    message: item.message || "",
    isRead: Boolean(Number(item.isRead ?? item.is_read ?? 0)),
    createdAt: item.createdAt ?? item.created_at,
  };
}

function NotificationBell({ onOpenOrders }) {
  const [notifications, setNotifications] = useState([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [loading, setLoading] = useState(false);

  const unreadCount = notifications.filter(
    (notification) => !notification.isRead
  ).length;

  // FETCH SAVED NOTIFICATIONS
  const fetchNotifications = async () => {
    const token = localStorage.getItem("adminToken");

    if (!token) return;

    try {
      setLoading(true);

      const response = await fetch(
        `${API_URL}/api/admin/notifications`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Failed to fetch notifications"
        );
      }

      const list = Array.isArray(data)
        ? data
        : Array.isArray(data.notifications)
        ? data.notifications
        : [];

      setNotifications(list.map(normalizeNotification));
    } catch (error) {
      console.error("FETCH NOTIFICATIONS ERROR:", error);
    } finally {
      setLoading(false);
    }
  };

  // SOCKET + INITIAL FETCH
  useEffect(() => {
    const token = localStorage.getItem("adminToken");

    if (!token) return;

    fetchNotifications();

    // NEW ORDER NOTIFICATION
    const handleNewOrder = (newNotification) => {
      const notification = normalizeNotification(newNotification);

      setNotifications((previous) => {
        const alreadyExists = previous.some(
          (item) =>
            String(item.id) === String(notification.id) ||
            String(item.orderId) === String(notification.orderId)
        );

        if (alreadyExists) {
          return previous;
        }

        return [notification, ...previous];
      });
    };

    // SOCKET CONNECTION
    const handleConnect = () => {
      console.log(
        "Admin notification socket connected:",
        adminSocket.id
      );
    };

    const handleConnectError = (error) => {
      console.error(
        "Admin notification socket error:",
        error.message
      );
    };

    const handleDisconnect = (reason) => {
      console.log(
        "Admin notification socket disconnected:",
        reason
      );
    };

    adminSocket.on("new-order-notification", handleNewOrder);
    adminSocket.on("connect", handleConnect);
    adminSocket.on("connect_error", handleConnectError);
    adminSocket.on("disconnect", handleDisconnect);

    if (!adminSocket.connected) {
      adminSocket.connect();
    }

    return () => {
      adminSocket.off("new-order-notification", handleNewOrder);
      adminSocket.off("connect", handleConnect);
      adminSocket.off("connect_error", handleConnectError);
      adminSocket.off("disconnect", handleDisconnect);

      // Do not disconnect here because other pages may use this socket.
    };
  }, []);

  // MARK NOTIFICATION AS READ
  const handleMarkAsRead = async (notification) => {
    if (notification.isRead) {
      onOpenOrders?.();
      setShowDropdown(false);
      return;
    }

    const token = localStorage.getItem("adminToken");

    try {
      const response = await fetch(
        `${API_URL}/api/admin/notifications/${notification.id}/read`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Failed to mark notification as read"
        );
      }

      setNotifications((previous) =>
        previous.map((item) =>
          item.id === notification.id
            ? { ...item, isRead: true }
            : item
        )
      );

      onOpenOrders?.();
      setShowDropdown(false);
    } catch (error) {
      console.error("MARK AS READ ERROR:", error);
      alert(error.message || "Could not update notification");
    }
  };

  // FORMAT DATE
  const formatDate = (dateValue) => {
    if (!dateValue) return "";

    const date = new Date(dateValue);

    if (Number.isNaN(date.getTime())) return "";

    return date.toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <div className="notification-wrapper">
      <button
        type="button"
        className="notification-bell"
        onClick={() => setShowDropdown((previous) => !previous)}
        aria-label="Open notifications"
        aria-expanded={showDropdown}
      >
        <span className="bell-icon">🔔</span>

        {unreadCount > 0 && (
          <span className="notification-count">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>

      {showDropdown && (
        <>
          <div
            className="notification-backdrop"
            onClick={() => setShowDropdown(false)}
          />

          <div className="notification-dropdown">
            <div className="notification-header">
              <div>
                <h3>Notifications</h3>
                <p>
                  {unreadCount} unread notification
                  {unreadCount !== 1 ? "s" : ""}
                </p>
              </div>

              <button
                type="button"
                className="notification-close"
                onClick={() => setShowDropdown(false)}
                aria-label="Close notifications"
              >
                ✕
              </button>
            </div>

            <div className="notification-list">
              {loading ? (
                <div className="notification-empty">
                  Loading notifications...
                </div>
              ) : notifications.length === 0 ? (
                <div className="notification-empty">
                  <span>🔔</span>
                  <p>No new order notifications</p>
                </div>
              ) : (
                notifications.map((notification) => (
                  <button
                    type="button"
                    key={notification.id}
                    className={`notification-item ${
                      notification.isRead ? "read" : "unread"
                    }`}
                    onClick={() => handleMarkAsRead(notification)}
                  >
                    <div className="notification-item-icon">
                      📦
                    </div>

                    <div className="notification-item-content">
                      <div className="notification-item-title">
                        <strong>{notification.title}</strong>

                        {!notification.isRead && (
                          <span className="unread-dot" />
                        )}
                      </div>

                      <p>{notification.message}</p>

                      <small>
                        {formatDate(notification.createdAt)}
                      </small>

                      {!notification.isRead && (
                        <span className="mark-read-text">
                          Click to mark as read
                        </span>
                      )}
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export default NotificationBell;
