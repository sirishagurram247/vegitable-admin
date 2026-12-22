
import React, { useEffect, useState, useRef } from "react";
import "./Orders.css";
import adminSocket from "../../adminSocket";

const API_URL = "http://localhost:5000";

const allStatuses = [
    // "Pending",
    "Confirmed",
    "Packed",
    "Shipped",
    "Out for Delivery",
    "Delivered",
    "Cancelled",
];

function Orders() {
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);

    // Store GPS watch IDs and pending socket connections
    const gpsWatchers = useRef(new Map());
    const pendingConnections = useRef(new Map());

    // =====================================
    // START GPS TRACKING
    // =====================================
    const startGPSTracking = (orderId) => {
        if (gpsWatchers.current.has(orderId)) return;
        if (pendingConnections.current.has(orderId)) return;

        if (!navigator.geolocation) {
            alert("GPS is not supported by this browser.");
            return;
        }

        if (!window.isSecureContext) {
            alert(
                "GPS requires HTTPS. Please open the Admin Dashboard using a secure HTTPS connection."
            );
            return;
        }

        const startWatching = () => {
            pendingConnections.current.delete(orderId);

            if (gpsWatchers.current.has(orderId)) return;

            const watchId = navigator.geolocation.watchPosition(
                (position) => {
                    const latitude = position.coords.latitude;
                    const longitude = position.coords.longitude;

                    console.log("Admin GPS:", latitude, longitude);

                    adminSocket.emit("admin-location-update", {
                        orderId,
                        latitude,
                        longitude,
                    });
                },
                (error) => {
                    console.error("GPS error:", error.message);

                    const currentWatchId =
                        gpsWatchers.current.get(orderId);

                    if (currentWatchId !== undefined) {
                        navigator.geolocation.clearWatch(currentWatchId);
                        gpsWatchers.current.delete(orderId);
                    }

                    alert(
                        "Unable to access GPS. Please check location permission and try again."
                    );
                },
                {
                    enableHighAccuracy: true,
                    maximumAge: 5000,
                    timeout: 15000,
                }
            );

            gpsWatchers.current.set(orderId, watchId);
            console.log("GPS tracking started for order:", orderId);
        };

        if (adminSocket.connected) {
            startWatching();
        } else {
            pendingConnections.current.set(orderId, startWatching);
            adminSocket.connect();
        }
    };

    // =====================================
    // STOP GPS TRACKING
    // =====================================
   
const stopGPSTracking = (orderId) => {
    // Stop active GPS watcher
    const watchId = gpsWatchers.current.get(orderId);

    if (watchId !== undefined) {
        navigator.geolocation.clearWatch(watchId);
        gpsWatchers.current.delete(orderId);
    }

    // Cancel pending GPS start
    pendingConnections.current.delete(orderId);

    console.log("GPS tracking stopped for order:", orderId);

    // Notify backend to stop accepting GPS for this order
    adminSocket.emit("admin-stop-location", { orderId });
};


    // =====================================
    // FETCH ALL ORDERS
    // =====================================
    const fetchOrders = async () => {
        try {
            const token = localStorage.getItem("adminToken");

            const response = await fetch(
                `${API_URL}/api/admin/orders`,
                {
                    method: "GET",
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message || "Failed to fetch orders"
                );
            }

            setOrders(data.orders || []);
            // Restart GPS for orders already Out for Delivery
(data.orders || []).forEach((order) => {
    if (order.status === "Out for Delivery") {
        startGPSTracking(Number(order.id));
    }
});

        } catch (error) {
            console.error("Fetch orders error:", error);
            alert(error.message);
        } finally {
            setLoading(false);
        }
    };

    // =====================================
    // SOCKET CONNECTION
    // =====================================
    useEffect(() => {
        const handleConnect = () => {
            console.log("Admin GPS socket connected");

            // Start any GPS watchers waiting for socket connection
            pendingConnections.current.forEach((startWatching) => {
                startWatching();
            });
        };

        const handleSocketError = (error) => {
            console.error("Admin socket error:", error.message);
        };

        adminSocket.on("connect", handleConnect);
        adminSocket.on("connect_error", handleSocketError);

        adminSocket.connect();

        fetchOrders();

        return () => {
            // Stop every active GPS watcher
            gpsWatchers.current.forEach((watchId) => {
                navigator.geolocation.clearWatch(watchId);
            });

            gpsWatchers.current.clear();

            pendingConnections.current.clear();

            adminSocket.off("connect", handleConnect);
            adminSocket.off("connect_error", handleSocketError);
            adminSocket.disconnect();

            console.log("Admin GPS socket disconnected");
        };
    }, []);

    // =====================================
    // UPDATE ORDER STATUS
    // =====================================
    const updateStatus = async (orderId, newStatus) => {
        const order = orders.find(
            (item) => Number(item.id) === Number(orderId)
        );

        if (!order) return;

        const currentStatus = order.status || "confirmed";

        const beforeShipping = [
            
            "Confirmed",
            "Packed",
        ].includes(currentStatus);

        if (
            newStatus === "Cancelled" &&
            !beforeShipping
        ) {
            alert("Orders cannot be cancelled after shipping.");
            return;
        }

        let expected_delivery_time =
            order.expected_delivery_time || null;

        if (newStatus === "Out for Delivery") {
    const enteredTime = window.prompt(
        "Enter expected delivery time (24-hour format)\nExample: 18:30 for 6:30 PM"
    );

    if (!enteredTime) return;

    // Validate HH:mm format
    if (!/^([01]\d|2[0-3]):([0-5]\d)$/.test(enteredTime)) {
        alert("Please enter a valid time. Example: 18:30");
        return;
    }

    // Get today's date using Admin's local time
    const now = new Date();

    const [hours, minutes] = enteredTime.split(":").map(Number);

    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");

    // MySQL DATETIME format: YYYY-MM-DD HH:mm:ss
    expected_delivery_time =
        `${year}-${month}-${day} ${enteredTime}:00`;
}

       const confirmed = window.confirm(
    `Change order ${order.order_number || `#${order.id}`} from ${currentStatus} to ${newStatus}?`
    );

        if (!confirmed) return;

        try {
            const token = localStorage.getItem("adminToken");

            const response = await fetch(
                `${API_URL}/api/admin/orders/${orderId}/status`,
                {
                    method: "PUT",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${token}`,
                    },
                    body: JSON.stringify({
                        status: newStatus,
                        expected_delivery_time,
                    }),
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message || "Failed to update order status"
                );
            }

            setOrders((previousOrders) =>
                previousOrders.map((item) =>
                    Number(item.id) === Number(orderId)
                        ? {
                            ...item,
                            status: newStatus,
                            expected_delivery_time:
                                newStatus === "Out for Delivery"
                                    ? expected_delivery_time
                                    : item.expected_delivery_time,
                        }
                        : item
                )
            );

            // Automatically start GPS
            if (newStatus === "Out for Delivery") {
                startGPSTracking(Number(orderId));
            }

            // Automatically stop GPS
            if (newStatus === "Delivered") {
                stopGPSTracking(Number(orderId));
            }

            alert(
    `Order ${order.order_number || `#${order.id}`} updated to ${newStatus}.`
);

        } catch (error) {
            console.error("Update status error:", error);
            alert(error.message);
        }
    };

    // =====================================
    // LOADING
    // =====================================
    if (loading) {
        return (
            <div className="orders-page">
                <h1>Orders</h1>
                <p>Loading orders...</p>
            </div>
        );
    }

    // =====================================
    // ORDERS UI
    // =====================================
    return (
        <div className="orders-page">

            <div className="orders-header">
                <div>
                    <h1>Orders</h1>
                    <p>Manage customer orders</p>
                </div>

                <div className="order-count">
                    {orders.length} Orders
                </div>
            </div>

            {orders.length === 0 ? (
                <div className="empty-orders">
                    <h2>No Orders Found</h2>
                    <p>There are no customer orders yet.</p>
                </div>
            ) : (
                <div className="orders-table-container">

                    <table className="orders-table">

                        <thead>
                            <tr>
                                <th>Order ID</th>
                                <th>Customer</th>
                                <th>Product</th>
                                <th>Quantity</th>
                                <th>Total</th>
                                <th>Date</th>
                                <th>Status</th>
                            </tr>
                        </thead>

                        <tbody>

                            {orders.map((order) => {
                                const currentStatus =
                                    order.status || "Confirmed";

                                const canCancel = [
                                    // "Pending",
                                    "Confirmed",
                                    "Packed",
                                ].includes(currentStatus);

                                const visibleStatuses =
                                    allStatuses.filter(
                                        (status) =>
                                            status !== "Cancelled" ||
                                            canCancel ||
                                            currentStatus === "Cancelled"
                                    );

                                return (
                                    <tr key={order.id}>

                                        <td>
                                       <strong className="customer-order-id">
                                       {order.order_number || `#${order.id}`}
                                       </strong>
                                        </td>

                                        <td>
                                            <div className="customer-info">
                                                <strong>
                                                    {order.full_name || "N/A"}
                                                </strong>
                                                <span>
                                                    {order.email || "N/A"}
                                                </span>
                                            </div>
                                        </td>

                                        <td>
                                            <div className="product-info">
                                                {order.items?.length > 0 ? (
                                                    order.items.map((item) => (
                                                        <div
                                                            key={item.id}
                                                            className="product-info"
                                                        >
                                                            <img
                                                                src={`${API_URL}${item.product_image}`}
                                                                alt={item.product_name}
                                                                onError={(e) => {
                                                                    e.target.style.display = "none";
                                                                }}
                                                            />

                                                            <div>
                                                                <strong>
                                                                    {item.product_name}
                                                                </strong>
                                                            </div>
                                                        </div>
                                                    ))
                                                ) : (
                                                    <span>No products</span>
                                                )}
                                            </div>
                                        </td>

                                        <td>
                                            {order.items?.length > 0
                                                ? order.items.map((item) => (
                                                    <div key={item.id}>
                                                        {item.quantity} {item.unit}
                                                    </div>
                                                ))
                                                : 0}
                                        </td>

                                        <td>
                                            ₹
                                            {Number(
                                                order.total_amount || 0
                                            ).toFixed(2)}
                                        </td>

                                        <td>
                                            {order.created_at
                                                ? new Date(
                                                    order.created_at
                                                ).toLocaleDateString("en-IN")
                                                : "N/A"}
                                        </td>

                                        <td>
                                            <select
                                                value={currentStatus}
                                                onChange={(e) =>
                                                    updateStatus(
                                                        order.id,
                                                        e.target.value
                                                    )
                                                }
                                                className={`status-select ${currentStatus
                                                    .toLowerCase()
                                                    .replaceAll(" ", "-")}`}
                                            >
                                                {visibleStatuses.map(
                                                    (status) => (
                                                        <option
                                                            key={status}
                                                            value={status}
                                                        >
                                                            {status}
                                                        </option>
                                                    )
                                                )}
                                            </select>

                                            {currentStatus ===
                                                "Out for Delivery" &&
                                                order.expected_delivery_time && (
                                                    <small className="delivery-time">
                                                        Expected:{" "}
                                                       {new Date(
                                                     String(order.expected_delivery_time).replace(" ", "T")
                                                         ).toLocaleTimeString("en-IN", {
                                                         hour: "2-digit",
                                                         minute: "2-digit",
                                                         hour12: true,
                                                         })}
                                                    </small>
                                                )}
                                        </td>

                                    </tr>
                                );
                            })}

                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
}

export default Orders;
