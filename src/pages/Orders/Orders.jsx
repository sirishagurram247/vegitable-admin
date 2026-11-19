import React, { useEffect, useState } from "react";
import "./Orders.css";

function Orders() {
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);

    const fetchOrders = async () => {
        try {
            const response = await fetch(
                "http://localhost:5000/api/admin/orders"
            );

            const data = await response.json();

            console.log("ADMIN ORDERS:", data);

            if (!response.ok) {
                throw new Error(data.message || "Failed to fetch orders");
            }

            setOrders(data.orders || []);
        } catch (error) {
            console.error("Fetch orders error:", error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchOrders();
    }, []);

   const updateStatus = async (orderId, status) => {
    let expected_delivery_time = null;

    if (status === "Out for Delivery") {
        expected_delivery_time = window.prompt(
            "Expected delivery date/time enter cheyyandi (YYYY-MM-DDTHH:mm)\nExample: 2026-11-04T18:00"
        );

        // Cancel click chesthe status update avvadu
        if (!expected_delivery_time) {
            return;
        }
    }

    try {
        const response = await fetch(
            `http://localhost:5000/api/admin/orders/${orderId}/status`,
            {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    status,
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
            previousOrders.map((order) =>
                order.id === orderId
                    ? {
                        ...order,
                        status,
                        expected_delivery_time,
                    }
                    : order
            )
        );
    } catch (error) {
        console.error("Update status error:", error);
        alert(error.message);
    }
};
    if (loading) {
        return (
            <div className="orders-page">
                <h1>Orders</h1>
                <p>Loading orders...</p>
            </div>
        );
    }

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

                            {orders.map((order) => (

                                <tr key={order.id}>

                                    <td>
                                        <strong>#{order.id}</strong>
                                    </td>

                                    <td>
    <div className="customer-info">
        <strong>{order.full_name || "N/A"}</strong>
        <span>{order.email || "N/A"}</span>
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
                        src={`http://localhost:5000${item.product_image}`}
                        alt={item.product_name}
                        onError={(e) => {
                            e.target.style.display = "none";
                        }}
                    />

                    <div>
                        <strong>{item.product_name}</strong>
                        <span>
                           ₹{Number(order.total_amount || 0).toFixed(2)}
                        </span>
                    </div>
                </div>
            ))
        ) : (
            <span>No products</span>
        )}
    </div>
</td>

                                    <td>
    {order.items?.length > 0 ? (
        order.items.map((item) => (
            <div key={item.id}>
                {item.quantity} {item.unit}
            </div>
        ))
    ) : (
        0
    )}
</td>

                                    <td>
                                        {new Date(
                                            order.created_at
                                        ).toLocaleDateString("en-IN")}
                                    </td>

                                    <td>

                                        <select
    value={order.status}
    onChange={(e) =>
        updateStatus(order.id, e.target.value)
    }
    className={`status-select ${order.status
        .toLowerCase()
        .replaceAll(" ", "-")}`}
>
    <option value="Confirmed">Confirmed</option>
    <option value="Packed">Packed</option>
    <option value="Out for Delivery">Out for Delivery</option>
    <option value="Delivered">Delivered</option>
    <option value="Cancelled">Cancelled</option>
</select>
                                     
{order.status === "Out for Delivery" &&
    order.expected_delivery_time && (
        <small className="delivery-time">
            Expected:{" "}
            {new Date(
                order.expected_delivery_time
            ).toLocaleString("en-IN", {
                day: "2-digit",
                month: "short",
                hour: "2-digit",
                minute: "2-digit",
            })}
        </small>
    )}
                                    </td>

                                </tr>

                            ))}

                        </tbody>

                    </table>

                </div>
            )}

        </div>
    );
}

export default Orders;