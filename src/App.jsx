import { useEffect, useState } from "react";
import "./App.css";

import Orders from "./pages/Orders/Orders";
import OrderManagement from "./pages/Orders/OrderManagement/OrderManagement";
import { enablePushNotifications } from "./utils/notifications";
import AdminLogin from "./pages/Orders/AdminLogin/AdminLogin.jsx";
import NotificationBell from "./components/NotificationBell";


function App() {
  const [activePage, setActivePage] = useState("Dashboard");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [totalOrders, setTotalOrders] = useState(0);
  const [totalCustomers, setTotalCustomers] = useState(0);
  const [showProductForm, setShowProductForm] = useState(false);
  const [productList, setProductList] = useState([]);
  const [editingProductId, setEditingProductId] = useState(null);

  const [admin, setAdmin] = useState(() => {
    const token = localStorage.getItem("adminToken");
    const adminData = localStorage.getItem("adminData");

    if (token && adminData) {
      try {
        return JSON.parse(adminData);
      } catch {
        localStorage.removeItem("adminToken");
        localStorage.removeItem("adminData");
      }
    }

    return null;
  });

  const categories = [
    "Leafy Vegetables",
    "Root Vegetables",
    "Fresh Vegetables",
  ];

  const [productForm, setProductForm] = useState({
    name: "",
    description: "",
    price: "",
    category: "",
    image: null,
    stock: "",
    unit: "",
    rating: "",
  });

  /* =========================
     ENABLE NOTIFICATIONS
  ========================= */

  const handleEnableNotifications = async () => {
    try {
      const message = await enablePushNotifications();
      alert(message);
    } catch (error) {
      console.error("Notification error:", error);
      alert(error.message || "Failed to enable notifications");
    }
  };

  /* =========================
     FORM CHANGE
  ========================= */

  const handleProductChange = (e) => {
    const { name, value } = e.target;

    setProductForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };
  
  /* =========================
   FETCH TOTAL ORDERS
========================= */

const fetchTotalOrders = async () => {
  try {
    const token = localStorage.getItem("adminToken");

    const response = await fetch(
      "http://localhost:5000/api/admin/orders",
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Failed to fetch orders");
    }

    setTotalOrders(
      Array.isArray(data.orders) ? data.orders.length : 0
    );

  } catch (error) {
    console.error("Total orders error:", error);
  }
};

const fetchTotalCustomers = async () => {
  try {
    const token = localStorage.getItem("adminToken");

    console.log("Admin token exists:", !!token);

    const response = await fetch(
      "http://localhost:5000/api/admin/orders/customers/count",
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    console.log("Customer API status:", response.status);

    const data = await response.json();

    console.log("Customer API response:", data);

    if (!response.ok) {
      throw new Error(data.message || "Failed to fetch customers");
    }

    setTotalCustomers(Number(data.totalCustomers) || 0);

  } catch (error) {
    console.error("Total customers error:", error);
  }
};
  /* =========================
     FETCH PRODUCTS
  ========================= */

  const fetchProducts = async () => {
    try {
      const response = await fetch(
        "http://localhost:5000/api/products"
      );

      const data = await response.json();

      console.log("API Status:", response.status);
      console.log("API Response:", data);

      if (!response.ok) {
        throw new Error(
          data.message || "Failed to fetch products"
        );
      }

      const products = Array.isArray(data)
        ? data
        : data.products;

      if (!Array.isArray(products)) {
        throw new Error(
          "Products array not found in API response"
        );
      }

      setProductList(products);
    } catch (error) {
      console.error("Failed to fetch products:", error);
      setProductList([]);
    }
  };

  useEffect(() => {
    if (admin) {
      fetchProducts();
      fetchTotalOrders();
      fetchTotalCustomers();
    }
  }, [admin]);

 ;

  /* =========================
     EDIT PRODUCT
  ========================= */

  const handleEditProduct = (product) => {
    setEditingProductId(product.id);

    setProductForm({
      name: product.name ?? "",
      description: product.description ?? "",
      price: product.price ?? "",
      category: product.category ?? "",
      image: null,
      stock: product.stock ?? "",
      unit: product.unit ?? "",
      rating: product.rating ?? "",
    });

    setShowProductForm(true);

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  /* =========================
     ADD / UPDATE PRODUCT
  ========================= */

  const handleAddProduct = async (e) => {
    e.preventDefault();

    try {
      const formData = new FormData();

      formData.append("name", productForm.name);
      formData.append("description", productForm.description);
      formData.append("price", productForm.price);
      formData.append("category", productForm.category);
      formData.append("stock", productForm.stock);
      formData.append("unit", productForm.unit);
      formData.append("rating", productForm.rating || 0);

      if (productForm.image instanceof File) {
        formData.append("image", productForm.image);
      }

      const isEditing = editingProductId !== null;

      const url = isEditing
        ? `http://localhost:5000/api/products/${editingProductId}`
        : "http://localhost:5000/api/products";

      const response = await fetch(url, {
        method: isEditing ? "PUT" : "POST",
        body: formData,
      });

      const data = await response.json();

      console.log("Server response:", data);

      if (!response.ok) {
        throw new Error(
          data.message ||
            `Failed to ${isEditing ? "update" : "add"} product`
        );
      }

      alert(
        isEditing
          ? "Product updated successfully! ✅"
          : "Product added successfully! ✅"
      );

      await fetchProducts();

      setEditingProductId(null);

      setProductForm({
        name: "",
        description: "",
        price: "",
        category: "",
        image: null,
        stock: "",
        unit: "",
        rating: "",
      });

      setShowProductForm(false);
    } catch (error) {
      console.error("Save product error:", error);
      alert(error.message || "Something went wrong");
    }
  };

  /* =========================
     DELETE PRODUCT
  ========================= */

  const handleDeleteProduct = async (id) => {
    const confirmDelete = window.confirm(
      "Are you sure you want to delete this product?"
    );

    if (!confirmDelete) {
      return;
    }

    try {
      const response = await fetch(
        `http://localhost:5000/api/products/${id}`,
        {
          method: "DELETE",
        }
      );

      const data = await response.json();

      console.log("Delete response:", data);

      if (!response.ok) {
        throw new Error(
          data.message || "Failed to delete product"
        );
      }

      alert("Product deleted successfully! 🗑️");

      setProductList((prevProducts) =>
        prevProducts.filter((product) => product.id !== id)
      );
    } catch (error) {
      console.error(error);
      alert(error.message || "Something went wrong");
    }
  };

  /* =========================
     OPEN ADD PRODUCT FORM
  ========================= */

  const handleAddProductButton = () => {
    setEditingProductId(null);

    setProductForm({
      name: "",
      description: "",
      price: "",
      category: "",
      image: null,
      stock: "",
      unit: "",
      rating: "",
    });

    setShowProductForm(!showProductForm);
  };

  /* =========================
     MENU ITEMS
  ========================= */

  const menuItems = [
    "Dashboard",
    "Products",
    "Orders",
    "Order Management",
    "Customers",
  ];

  /* =========================
     ADMIN LOGIN
  ========================= */

  const handleAdminLogin = (data) => {
    localStorage.setItem("adminToken", data.token);
    localStorage.setItem("adminData", JSON.stringify(data.admin));

    setAdmin(data.admin);
  };

  /* =========================
     ADMIN LOGOUT
  ========================= */

  const handleLogout = () => {
    localStorage.removeItem("adminToken");
    localStorage.removeItem("adminData");

    setAdmin(null);
    setSidebarOpen(false);
  };

  /* =========================
     SIDEBAR MENU CLICK
  ========================= */

  const handleMenuClick = (item) => {
    setActivePage(item);
    setSidebarOpen(false);
  };

  if (!admin) {
    return <AdminLogin onLogin={handleAdminLogin} />;
  }

  return (
    <div className="admin-container">

      {/* =========================
          HAMBURGER BUTTON
      ========================= */}

      <button
        type="button"
        className="hamburger-btn"
        onClick={() => setSidebarOpen((prev) => !prev)}
        aria-label="Toggle navigation menu"
        aria-expanded={sidebarOpen}
      >
        {sidebarOpen ? "✕" : "☰"}
      </button>

      {/* =========================
          MOBILE OVERLAY
      ========================= */}

      {sidebarOpen && (
        <div
          className="sidebar-overlay"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* =========================
          SIDEBAR
      ========================= */}

      <aside
        className={`sidebar ${
          sidebarOpen ? "sidebar-open" : ""
        }`}
      >
        <div className="logo">
          🥕 Vegetable Admin
        </div>

        <nav>
          {menuItems.map((item) => (
            <button
              key={item}
              type="button"
              className={
                activePage === item
                  ? "menu-item active"
                  : "menu-item"
              }
              onClick={() => handleMenuClick(item)}
            >
              {item === "Dashboard" && "📊"}
              {item === "Products" && "🥦"}
              {item === "Orders" && "📦"}
              {item === "Order Management" && "📋"}
              {item === "Customers" && "👥"}

              <span>{item}</span>
            </button>
          ))}
        </nav>

        <button
          className="logout"
          onClick={handleLogout}
        >
          🚪 Logout
        </button>
      </aside>

      {/* =========================
          MAIN CONTENT
      ========================= */}

      <main className="main-content">

        {/* TOP BAR */}

        <header className="topbar">
          <div>
            <h1>{activePage}</h1>

            <p>
              Welcome to Vegetable Store Admin Panel
            </p>
          </div>

          <div className="admin-profile">

  {/* IN-APP NEW ORDER NOTIFICATIONS */}
  <NotificationBell
    onOpenOrders={() => setActivePage("Orders")}
  />

  {/* EXISTING BROWSER PUSH NOTIFICATIONS */}
  <button
    type="button"
    className="notification-button"
    onClick={handleEnableNotifications}
  >
    🔔 Enable Notifications
  </button>

  <span className="admin-profile-name">
    👤 vamsi vangalapati
  </span>

</div>
        </header>

        {/* =========================
            DASHBOARD
        ========================= */}

        {activePage === "Dashboard" && (
          <section>
            <div className="cards">

              <div className="dashboard-card">
                <div className="card-icon">🥦</div>

                <div>
                  <h3>Total Products</h3>
                  <h2>{productList.length}</h2>
                </div>
              </div>

              <div className="dashboard-card">
                <div className="card-icon">👥</div>

                <div>
                  <h3>Total Customers</h3>
                  <h2>{totalCustomers}</h2>
                </div>
              </div>

              <div className="dashboard-card">
                <div className="card-icon">📦</div>

                <div>
                  <h3>Total Orders</h3>
                  <h2>{totalOrders}</h2>
                </div>
              </div>

              <div className="dashboard-card">
                <div className="card-icon">💰</div>

                <div>
                  <h3>Total Sales</h3>
                  <h2>0</h2>
                </div>
              </div>

            </div>

            <div className="welcome-box">
              <h2>Welcome Admin 👋</h2>

              <p>
                Manage products, orders and customers
                from this dashboard.
              </p>
            </div>
          </section>
        )}

        {/* =========================
            PRODUCTS
        ========================= */}

        {activePage === "Products" && (
          <section className="page-section">

            <div className="section-header">
              <h2>Products Management</h2>

              <button
                className="add-button"
                onClick={handleAddProductButton}
              >
                + Add Product
              </button>
            </div>

            {/* PRODUCT FORM */}

            {showProductForm && (
              <div className="product-form">

                <h3>
                  {editingProductId
                    ? "Edit Product"
                    : "Add New Product"}
                </h3>

                <form onSubmit={handleAddProduct}>
                  <div className="form-grid">

                    <input
                      type="text"
                      name="name"
                      placeholder="Product Name"
                      value={productForm.name}
                      onChange={handleProductChange}
                      required
                    />

                    <select
                      name="category"
                      value={productForm.category}
                      onChange={handleProductChange}
                      required
                    >
                      <option value="">
                        Select Category
                      </option>

                      {categories.map((category) => (
                        <option
                          key={category}
                          value={category}
                        >
                          {category}
                        </option>
                      ))}
                    </select>

                    <input
                      type="number"
                      name="price"
                      placeholder="Price"
                      value={productForm.price}
                      onChange={handleProductChange}
                      required
                    />

                    <input
                      type="number"
                      name="stock"
                      placeholder="Stock"
                      value={productForm.stock}
                      onChange={handleProductChange}
                      required
                    />

                    <input
                      type="text"
                      name="unit"
                      placeholder="Unit (kg / piece)"
                      value={productForm.unit}
                      onChange={handleProductChange}
                      required
                    />

                    <input
                      type="number"
                      step="0.1"
                      min="0"
                      max="5"
                      name="rating"
                      placeholder="Rating"
                      value={productForm.rating}
                      onChange={handleProductChange}
                    />

                    <input
                      type="file"
                      name="image"
                      accept="image/*"
                      onChange={(e) =>
                        setProductForm((prev) => ({
                          ...prev,
                          image: e.target.files[0],
                        }))
                      }
                    />

                  </div>

                  <textarea
                    name="description"
                    placeholder="Product Description"
                    value={productForm.description}
                    onChange={handleProductChange}
                    required
                  />

                  <button
                    type="submit"
                    className="save-button"
                  >
                    {editingProductId
                      ? "Update Product"
                      : "Save Product"}
                  </button>

                  {editingProductId && (
                    <button
                      type="button"
                      className="cancel-button"
                      onClick={() => {
                        setEditingProductId(null);

                        setProductForm({
                          name: "",
                          description: "",
                          price: "",
                          category: "",
                          image: null,
                          stock: "",
                          unit: "",
                          rating: "",
                        });

                        setShowProductForm(false);
                      }}
                    >
                      Cancel
                    </button>
                  )}
                </form>
              </div>
            )}

            {/* PRODUCTS TABLE */}

            <div className="products-table-container">
              <h3>All Products</h3>

              <table className="products-table">
                <thead>
                  <tr>
                    <th>Image</th>
                    <th>Name</th>
                    <th>Price</th>
                    <th>Category</th>
                    <th>Stock</th>
                    <th>Unit</th>
                    <th>Rating</th>
                    <th>Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {productList.length === 0 ? (
                    <tr>
                      <td
                        colSpan="8"
                        className="no-products"
                      >
                        No products found.
                      </td>
                    </tr>
                  ) : (
                    productList.map((product) => (
                      <tr key={product.id}>

                        <td>
                          {product.image ? (
                            <img
                              src={
                                product.image.startsWith("http")
                                  ? product.image
                                  : `http://localhost:5000${
                                      product.image.startsWith("/")
                                        ? product.image
                                        : `/${product.image}`
                                    }`
                              }
                              alt={product.name}
                              className="admin-product-image"
                              onError={(e) => {
                                e.currentTarget.style.display = "none";
                              }}
                            />
                          ) : (
                            <div className="no-image">
                              🥦
                            </div>
                          )}
                        </td>

                        <td>{product.name}</td>

                        <td>₹{product.price}</td>

                        <td>{product.category}</td>

                        <td>{product.stock}</td>

                        <td>{product.unit}</td>

                        <td>⭐ {product.rating}</td>

                        <td className="action-buttons">
                          <button
                            className="edit-button"
                            onClick={() =>
                              handleEditProduct(product)
                            }
                          >
                            ✏️ Edit
                          </button>

                          <button
                            className="delete-button"
                            onClick={() =>
                              handleDeleteProduct(product.id)
                            }
                          >
                            🗑️ Delete
                          </button>
                        </td>

                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* =========================
            ORDERS
        ========================= */}

        {activePage === "Orders" && <Orders />}

        {/* =========================
            ORDER MANAGEMENT
        ========================= */}

        {activePage === "Order Management" && (
          <OrderManagement />
        )}

        {/* =========================
            CUSTOMERS
        ========================= */}

        {activePage === "Customers" && (
          <section className="page-section">

            <div className="section-header">
              <h2>Customers Management</h2>
            </div>

            <div className="empty-box">
              <h3>👥 Customers</h3>

              <p>
                Registered customers will appear here.
              </p>
            </div>

          </section>
        )}

      </main>
    </div>
  );
}

export default App;