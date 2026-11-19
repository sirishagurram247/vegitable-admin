
import { useEffect, useState } from "react";
import "./App.css";
import Orders from "./pages/Orders/Orders";
import { enablePushNotifications } from "./utils/notifications";
import AdminLogin from "./pages/Orders/AdminLogin/AdminLogin.jsx";
function App() {
  const [activePage, setActivePage] = useState("Dashboard");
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
  const handleEnableNotifications = async () => {
  try {
    const message = await enablePushNotifications();
    alert(message);
  } catch (error) {
    console.error("Notification error:", error);
    alert(error.message || "Failed to enable notifications");
  }
};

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
     FORM CHANGE
  ========================= */

  const handleProductChange = (e) => {
    const { name, value } = e.target;

    setProductForm({
      ...productForm,
      [name]: value,
    });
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
      throw new Error("Products array not found in API response");
    }

    setProductList(products);
  } catch (error) {
    console.error("Failed to fetch products:", error);
    setProductList([]);
  }
};
useEffect(() => {
  fetchProducts();
}, []);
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

  // Scroll to the form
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

    // Include the image only when a new one is selected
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

    // Refresh products from the backend
    await fetchProducts();

    // Reset form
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

    // Close the form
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

      // Remove from screen
      setProductList((prevProducts) =>
        prevProducts.filter(
          (product) => product.id !== id
        )
      );

    } catch (error) {
      console.error(error);

      alert(
        error.message || "Something went wrong"
      );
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
     MENU
  ========================= */

  const menuItems = [
    "Dashboard",
    "Products",
    "Orders",
    "Users",
  ];
  const handleAdminLogin = (data) => {
    localStorage.setItem("adminToken", data.token);
    localStorage.setItem("adminData", JSON.stringify(data.admin));
    setAdmin(data.admin);
};

const handleLogout = () => {
    localStorage.removeItem("adminToken");
    localStorage.removeItem("adminData");
    setAdmin(null);
};
if (!admin) {
    return <AdminLogin onLogin={handleAdminLogin} />;
}
  return (
    <div className="admin-container">

      {/* =========================
          SIDEBAR
      ========================= */}

      <aside className="sidebar">

        <div className="logo">
          🥕 Vegetable Admin
        </div>

        <nav>
  {menuItems.map((item) => (
    <button
      key={item}
      className={
        activePage === item
          ? "menu-item active"
          : "menu-item"
      }
      onClick={() => setActivePage(item)}
    >
      {item === "Dashboard" && "📊"}
      {item === "Products" && "🥦"}
      {item === "Orders" && "📦"}
      {item === "Users" && "👥"}

      <span>{item}</span>
    </button>
  ))}
</nav>
<button className="logout" onClick={handleLogout}>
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
  <button
    type="button"
    className="notification-button"
    onClick={handleEnableNotifications}
  >
    🔔 Enable Notifications
  </button>

  👤 Admin
</div>

        </header>

        {/* =========================
            DASHBOARD
        ========================= */}

        {activePage === "Dashboard" && (
          <section>

            <div className="cards">

              <div className="dashboard-card">

                <div className="card-icon">
                  🥦
                </div>

                <div>
                  <h3>Total Products</h3>
                  <h2>{productList.length}</h2>
                </div>

              </div>

              <div className="dashboard-card">

                <div className="card-icon">
                  👥
                </div>

                <div>
                  <h3>Total Users</h3>
                  <h2>0</h2>
                </div>

              </div>

              <div className="dashboard-card">

                <div className="card-icon">
                  📦
                </div>

                <div>
                  <h3>Total Orders</h3>
                  <h2>0</h2>
                </div>

              </div>

              <div className="dashboard-card">

                <div className="card-icon">
                  💰
                </div>

                <div>
                  <h3>Total Sales</h3>
                  <h2>₹0</h2>
                </div>

              </div>

            </div>

            <div className="welcome-box">

              <h2>
                Welcome Admin 👋
              </h2>

              <p>
                Manage products, orders and users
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

              <h2>
                Products Management
              </h2>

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

                    {/* NAME */}

                    <input
                      type="text"
                      name="name"
                      placeholder="Product Name"
                      value={productForm.name}
                      onChange={handleProductChange}
                      required
                    />

                    {/* CATEGORY */}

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

                    {/* PRICE */}

                    <input
                      type="number"
                      name="price"
                      placeholder="Price"
                      value={productForm.price}
                      onChange={handleProductChange}
                      required
                    />

                    {/* STOCK */}

                    <input
                      type="number"
                      name="stock"
                      placeholder="Stock"
                      value={productForm.stock}
                      onChange={handleProductChange}
                      required
                    />

                    {/* UNIT */}

                    <input
                      type="text"
                      name="unit"
                      placeholder="Unit (kg / piece)"
                      value={productForm.unit}
                      onChange={handleProductChange}
                      required
                    />

                    {/* RATING */}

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

                    {/* IMAGE */}

                    <input
                      type="file"
                      name="image"
                      accept="image/*"
                      onChange={(e) =>
                        setProductForm({
                          ...productForm,
                          image:
                            e.target.files[0],
                        })
                      }
                    />

                  </div>

                  {/* DESCRIPTION */}

                  <textarea
                    name="description"
                    placeholder="Product Description"
                    value={productForm.description}
                    onChange={handleProductChange}
                    required
                  />

                  {/* SAVE */}

                  <button
                    type="submit"
                    className="save-button"
                  >
                    {editingProductId
                      ? "Update Product"
                      : "Save Product"}
                  </button>

                  {/* CANCEL EDIT */}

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

              <h3>
                All Products
              </h3>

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

                        {/* IMAGE */}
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
    <div className="no-image">🥦</div>
  )}
</td>
  
                        {/* NAME */}

                        <td>
                          {product.name}
                        </td>

                        {/* PRICE */}

                        <td>
                          ₹{product.price}
                        </td>

                        {/* CATEGORY */}

                        <td>
                          {product.category}
                        </td>

                        {/* STOCK */}

                        <td>
                          {product.stock}
                        </td>

                        {/* UNIT */}

                        <td>
                          {product.unit}
                        </td>

                        {/* RATING */}

                        <td>
                          ⭐ {product.rating}
                        </td>

                        {/* ACTIONS */}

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
                              handleDeleteProduct(
                                product.id
                              )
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
            USERS
        ========================= */}

        {activePage === "Users" && (
          <section className="page-section">

            <div className="section-header">

              <h2>
                Users Management
              </h2>

            </div>

            <div className="empty-box">

              <h3>
                👥 Users
              </h3>

              <p>
                Registered users will appear here.
              </p>

            </div>

          </section>
        )}

      </main>

    </div>
  )};

export default App;
