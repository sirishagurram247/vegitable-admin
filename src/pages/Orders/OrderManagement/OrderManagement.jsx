
import React, { useEffect, useState } from "react";
import "./OrderManagement.css";

const API_URL = "http://localhost:5000";

const statuses = [
    "Confirmed",
    "Packed",
    "Shipped",
    "Out for Delivery",
    "Delivered",
];

function OrderManagement() {
    const [orders, setOrders] = useState([]);
    const [activeStatus, setActiveStatus] = useState("Confirmed");
    const [loading, setLoading] = useState(true);

    const fetchOrders = async () => {
        try {
            const token = localStorage.getItem("adminToken");

            const response = await fetch(
                `${API_URL}/api/admin/orders`,
                {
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
        } catch (error) {
            console.error("Order Management Error:", error);
            alert(error.message);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchOrders();
    }, []);

    const filteredOrders = orders.filter(
        (order) => order.status === activeStatus
    );

    const getOrderCount = (status) => {
        return orders.filter(
            (order) => order.status === status
        ).length;
    };

    const formatDate = (date) => {
        if (!date) return "N/A";

        return new Date(date).toLocaleString("en-IN", {
            dateStyle: "medium",
            timeStyle: "short",
        });
    };

    const formatExpectedTime = (date) => {
        if (!date) return "Not available";

        return new Date(
            String(date).replace(" ", "T")
        ).toLocaleString("en-IN", {
            dateStyle: "medium",
            hour: "2-digit",
            minute: "2-digit",
            hour12: true,
        });
    };

    return (
        <div className="order-management">

            <div className="om-header">
                <div>
                    <h2>Order Management</h2>
                    <p>Manage and monitor orders by their status.</p>
                </div>

                <button
                    className="om-refresh"
                    onClick={fetchOrders}
                >
                    ↻ Refresh Orders
                </button>
            </div>

            {/* STATUS TABS */}

            <div className="om-status-tabs">
                {statuses.map((status) => (
                    <button
                        key={status}
                        className={`om-status-tab ${
                            activeStatus === status ? "active" : ""
                        }`}
                        onClick={() => setActiveStatus(status)}
                    >
                        <span>{status}</span>
                        <strong>{getOrderCount(status)}</strong>
                    </button>
                ))}
            </div>

            {/* SELECTED STATUS */}

            <div className="om-orders-heading">
                <h3>{activeStatus} Orders</h3>
                <span>
                    {filteredOrders.length} Orders
                </span>
            </div>

            {loading ? (
                <div className="om-message">
                    Loading orders...
                </div>
            ) : filteredOrders.length === 0 ? (
                <div className="om-empty">
                    <div>📦</div>
                    <h3>No {activeStatus} Orders</h3>
                    <p>
                        Orders with this status will appear here.
                    </p>
                </div>
            ) : (
                <div className="om-order-list">

                    {filteredOrders.map((order) => (
                        <div
                            className="om-order-card"
                            key={order.id}
                        >

                            <div className="om-card-header">
                                <div>
                                    <h3>
                                        {order.order_number || `#${order.id}`}
                                    </h3>

                                    <p>
                                        Placed on {formatDate(order.created_at)}
                                    </p>
                                </div>

                                <span className={`om-status-badge ${activeStatus
                                    .toLowerCase()
                                    .replaceAll(" ", "-")}`}>
                                    {activeStatus}
                                </span>
                            </div>

                            <div className="om-customer">
                                <h4>Customer Details</h4>

                                <div className="om-details-grid">
                                    <p>
                                        <strong>Name:</strong>{" "}
                                        {order.full_name || "N/A"}
                                    </p>

                                    <p>
                                        <strong>Mobile:</strong>{" "}
                                        {order.mobile || "N/A"}
                                    </p>

                                    <p>
                                        <strong>Email:</strong>{" "}
                                        {order.email || "N/A"}
                                    </p>

                                    <p>
                                        <strong>Payment:</strong>{" "}
                                        {order.payment_method || "N/A"}
                                    </p>

                                    <p>
                                        <strong>Payment Status:</strong>{" "}
                                        {order.payment_status || "N/A"}
                                    </p>
                                </div>

                                <p className="om-address">
                                    <strong>Address:</strong>{" "}
                                    {[order.address, order.city, order.state, order.pincode]
                                        .filter(Boolean)
                                        .join(", ") || "N/A"}
                                </p>
                            </div>

                            <div className="om-products">
                                <h4>Ordered Products</h4>

                                {order.items?.length > 0 ? (
                                    order.items.map((item) => (
                                        <div
                                            className="om-product"
                                            key={item.id}
                                        >
                                            <div className="om-product-left">
                                                {item.product_image ? (
                                                    <img
                                                        src={
                                                            item.product_image.startsWith("http")
                                                                ? item.product_image
                                                                : `${API_URL}${item.product_image.startsWith("/")
                                                                    ? item.product_image
                                                                    : `/${item.product_image}`}`
                                                        }
                                                        alt={item.product_name}
                                                        onError={(e) => {
                                                            e.currentTarget.style.display = "none";
                                                        }}
                                                    />
                                                ) : (
                                                    <div className="om-no-image">
                                                        🥦
                                                    </div>
                                                )}

                                                <div>
                                                    <strong>
                                                        {item.product_name}
                                                    </strong>

                                                    <span>
                                                        Quantity: {item.quantity} {item.unit}
                                                    </span>
                                                </div>
                                            </div>

                                            <strong>
                                                ₹{Number(item.total_price || 0).toFixed(2)}
                                            </strong>
                                        </div>
                                    ))
                                ) : (
                                    <p>No product details available.</p>
                                )}
                            </div>

                            {activeStatus === "Out for Delivery" && (
                                <div className="om-delivery-time">
                                    <strong>Expected Delivery:</strong>{" "}
                                    {formatExpectedTime(
                                        order.expected_delivery_time
                                    )}
                                </div>
                            )}

                            <div className="om-card-footer">
                                <span>
                                    Subtotal: ₹
                                    {Number(order.subtotal || 0).toFixed(2)}
                                </span>

                                <span>
                                    Delivery: ₹
                                    {Number(order.delivery_fee || 0).toFixed(2)}
                                </span>

                                <strong>
                                    Total: ₹
                                    {Number(order.total_amount || 0).toFixed(2)}
                                </strong>
                            </div>

                        </div>
                    ))}

                </div>
            )}
        </div>
    );
}

export default OrderManagement;
