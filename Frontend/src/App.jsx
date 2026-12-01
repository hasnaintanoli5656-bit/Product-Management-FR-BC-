import { useEffect, useState } from "react";
import API from "./services/api";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

const initialForm = {
  name: "",
  description: "",
  price: "",
  category: "",
  stock: "",
  image: "",
};

function App() {
  const [products, setProducts] = useState([]);
  const [form, setForm] = useState(initialForm);
  const [editingId, setEditingId] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [imageUploading, setImageUploading] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const productsPerPage = 5;

  // GET PRODUCTS
  const fetchProducts = async () => {
    try {
      const response = await API.get("/products");
      setProducts(response.data.data);
      setError("");
    } catch (err) {
      setError("Products load nahi ho sake. Backend check karo.");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let ignore = false;

    const loadProducts = async () => {
      try {
        const response = await API.get("/products");

        if (!ignore) {
          setProducts(response.data.data);
          setError("");
        }
      } catch (err) {
        if (!ignore) {
          setError("Products load nahi ho sake. Backend check karo.");
        }
        console.error(err);
      } finally {
        if (!ignore) setLoading(false);
      }
    };

    loadProducts();

    return () => {
      ignore = true;
    };
  }, []);

  // INPUT CHANGE
  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
  };

  // Image Upload
  const handleImageUpload = async (e) => {
    const file = e.target.files[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast.error("Please select a valid image!");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error("Image size must be less than 5MB!");
      return;
    }

    try {
      setImageUploading(true);

      const formData = new FormData();
      formData.append("file", file);
      formData.append("upload_preset", "react_profile_upload");

      const response = await fetch(
        "https://api.cloudinary.com/v1_1/n1ziqc2m/image/upload",
        {
          method: "POST",
          body: formData,
        },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error?.message || "Image upload failed!");
      }

      setForm((prev) => ({
        ...prev,
        image: data.secure_url,
      }));

      toast.success("Image uploaded successfully!");
    } catch (error) {
      toast.error(error.message || "Image upload failed!");
    } finally {
      setImageUploading(false);
    }
  };

  // OPEN ADD MODAL
  const openAddModal = () => {
    setEditingId(null);
    setForm(initialForm);
    setShowModal(true);
  };

  // OPEN EDIT MODAL
  const openEditModal = (product) => {
    setEditingId(product._id);

    setForm({
      name: product.name,
      description: product.description,
      price: product.price,
      category: product.category,
      stock: product.stock,
      image: product.image || "",
    });

    setShowModal(true);
  };

  // CREATE / UPDATE
  const handleSubmit = async (e) => {
    e.preventDefault();

    // CLIENT-SIDE FORM VALIDATION
    if (imageUploading) {
      toast.info("Please wait until the image upload finishes.");
      return;
    }

    if (!form.name.trim()) {
      toast.error("Product name is required.");
      return;
    }

    if (!form.description.trim()) {
      toast.error("Product description is required.");
      return;
    }

    if (!form.category.trim()) {
      toast.error("Product category is required.");
      return;
    }

    const price = Number(form.price);
    const stock = Number(form.stock);

    if (form.price === "" || !Number.isFinite(price) || price < 0) {
      toast.error("Enter a valid price (0 or greater).");
      return;
    }

    if (
      form.stock === "" ||
      !Number.isInteger(stock) ||
      stock < 0
    ) {
      toast.error("Stock must be a whole number (0 or greater).");
      return;
    }

    try {
      setSaving(true);

      const productData = {
        ...form,
        name: form.name.trim(),
        description: form.description.trim(),
        category: form.category.trim(),
        price,
        stock,
      };

      if (editingId) {
        await API.put(`/products/${editingId}`, productData);
        toast.success("Product updated successfully!");
      } else {
        await API.post("/products", productData);
        toast.success("Product created successfully!");
      }

      setShowModal(false);
      setForm(initialForm);
      setEditingId(null);

      await fetchProducts();
    } catch (err) {
      toast.error(err.response?.data?.message || "Something went wrong!");
    } finally {
      setSaving(false);
    }
  };

  // DELETE
  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this product?")) {
      return;
    }

    try {
      await API.delete(`/products/${id}`);

      setProducts((prev) => prev.filter((product) => product._id !== id));
      toast.success("Product deleted successfully!");
    } catch (err) {
      toast.error(err.response?.data?.message || "Delete failed!");
    }
  };

  // SEARCH
  const filteredProducts = products.filter((product) =>
    `${product.name} ${product.category}`
      .toLowerCase()
      .includes(search.toLowerCase()),
  );

  // PAGINATION
  const totalPages = Math.ceil(filteredProducts.length / productsPerPage);
  const safeCurrentPage = Math.min(currentPage, Math.max(totalPages, 1));
  const indexOfLastProduct = safeCurrentPage * productsPerPage;
  const indexOfFirstProduct = indexOfLastProduct - productsPerPage;
  const currentProducts = filteredProducts.slice(
    indexOfFirstProduct,
    indexOfLastProduct,
  );

  const totalStock = products.reduce(
    (total, product) => total + Number(product.stock || 0),
    0,
  );

  const totalValue = products.reduce(
    (total, product) =>
      total + Number(product.price || 0) * Number(product.stock || 0),
    0,
  );

  const lowStock = products.filter((p) => p.stock <= 5).length;

  const scrollToProducts = () => {
    document.getElementById("products-section")?.scrollIntoView({
      behavior: "smooth",
    });
  };

  return (
    <div className="min-h-screen bg-slate-100 text-slate-800">
      {/* SIDEBAR */}
      <aside className="fixed inset-y-0 left-0 z-20 flex w-20 flex-col bg-slate-950 px-3 py-7 text-white md:w-64 md:px-5">
        <div className="mb-14 flex items-center justify-center gap-3 md:justify-start">
          <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-violet-600 text-2xl font-bold">
            P
          </div>

          <div className="hidden md:block">
            <h2 className="text-lg font-bold">Productly</h2>
            <p className="text-xs text-slate-400">Management</p>
          </div>
        </div>

        <p className="mb-4 hidden text-xs font-bold tracking-widest text-slate-500 md:block">
          MENU
        </p>

        <button
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          className="mb-3 flex items-center justify-center gap-3 rounded-xl bg-violet-600 px-3 py-3.5 text-sm font-semibold md:justify-start"
        >
          <span className="text-xl">▦</span>
          <span className="hidden md:inline">Dashboard</span>
        </button>

        <button
          onClick={scrollToProducts}
          className="flex items-center justify-center gap-3 rounded-xl px-3 py-3.5 text-sm text-slate-400 transition hover:bg-slate-800 hover:text-white md:justify-start"
        >
          <span className="text-xl">▣</span>
          <span className="hidden md:inline">Products</span>
        </button>

        <div className="mt-auto flex items-center justify-center gap-3 border-t border-slate-800 pt-5 md:justify-start">
          <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-slate-700 font-bold">
            HT
          </div>

          <div className="hidden md:block">
            <p className="text-sm font-semibold">Admin Panel</p>
            <p className="text-xs text-slate-400">Product Manager</p>
          </div>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <main className="ml-20 min-h-screen p-4 md:ml-64 md:p-8 lg:p-10">
        {/* HEADER */}
        <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="mb-2 text-xs text-slate-400">Workspace / Dashboard</p>
            <h1 className="text-2xl font-extrabold tracking-tight md:text-3xl">
              Product Dashboard
            </h1>
          </div>

          <button
            onClick={openAddModal}
            className="rounded-xl bg-violet-600 px-4 py-3 text-sm font-bold text-white shadow-lg shadow-violet-200 transition hover:-translate-y-0.5 hover:bg-violet-700"
          >
            + Add Product
          </button>
        </header>

        {/* WELCOME BANNER */}
        <section className="mb-7 flex items-center justify-between overflow-hidden rounded-2xl bg-gradient-to-r from-violet-700 to-indigo-500 p-6 text-white shadow-lg md:p-9">
          <div>
            <p className="mb-3 text-xs font-bold tracking-widest text-violet-200">
              WELCOME BACK 👋
            </p>

            <h2 className="mb-2 text-xl font-extrabold md:text-3xl">
              Manage your products
            </h2>

            <p className="text-sm text-violet-100">
              Keep track of your inventory in one place.
            </p>
          </div>

          <div className="hidden text-7xl opacity-30 sm:block">📦</div>
        </section>

        {/* STATISTICS */}
        <section className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[
            {
              title: "Total Products",
              value: products.length,
              icon: "▦",
              color: "bg-violet-100 text-violet-600",
            },
            {
              title: "Total Stock",
              value: totalStock,
              icon: "◈",
              color: "bg-blue-100 text-blue-600",
            },
            {
              title: "Total Value",
              value: `Rs. ${totalValue.toLocaleString("en-PK")}`,
              icon: "₹",
              color: "bg-emerald-100 text-emerald-600",
            },
            {
              title: "Low Stock",
              value: lowStock,
              icon: "◷",
              color: "bg-orange-100 text-orange-600",
            },
          ].map((stat) => (
            <div
              key={stat.title}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md"
            >
              <div
                className={`mb-4 grid h-11 w-11 place-items-center rounded-xl text-xl font-bold ${stat.color}`}
              >
                {stat.icon}
              </div>

              <p className="mb-2 text-sm text-slate-500">{stat.title}</p>

              <h2 className="break-words text-2xl font-extrabold">
                {stat.value}
              </h2>
            </div>
          ))}
        </section>

        {/* PRODUCTS SECTION */}
        <section
          id="products-section"
          className="scroll-mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
        >
          <div className="flex flex-col justify-between gap-4 border-b border-slate-100 p-5 md:flex-row md:items-center md:p-6">
            <div>
              <h2 className="text-xl font-bold">All Products</h2>
              <p className="mt-1 text-sm text-slate-400">
                Manage your product inventory
              </p>
            </div>

            <input
              type="text"
              placeholder="Search products..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-violet-500 focus:ring-4 focus:ring-violet-100 md:w-64"
            />
          </div>

          {error && (
            <div className="m-5 rounded-xl bg-red-50 p-4 text-sm text-red-600">
              {error}
            </div>
          )}

          {loading ? (
            <div className="animate-pulse p-5 md:p-6">
              <div className="mb-5 flex items-center justify-between">
                <div className="h-4 w-36 rounded bg-slate-200" />
                <div className="h-9 w-28 rounded-lg bg-slate-200" />
              </div>
              {[1, 2, 3, 4, 5].map((item) => (
                <div
                  key={item}
                  className="flex items-center gap-4 border-b border-slate-100 py-5"
                >
                  <div className="h-12 w-12 shrink-0 rounded-xl bg-slate-200" />
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="h-3 w-1/3 rounded bg-slate-200" />
                    <div className="h-3 w-1/2 rounded bg-slate-100" />
                  </div>
                  <div className="hidden h-6 w-20 rounded-full bg-slate-200 sm:block" />
                  <div className="hidden h-6 w-16 rounded bg-slate-200 md:block" />
                  <div className="h-8 w-16 rounded-lg bg-slate-200" />
                </div>
              ))}
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="p-16 text-center">
              <div className="mb-4 text-5xl">📦</div>
              <h3 className="mb-2 font-bold text-slate-700">
                No products found
              </h3>
              <p className="mb-5 text-sm text-slate-400">
                Add a new product to get started.
              </p>

              <button
                onClick={openAddModal}
                className="rounded-lg bg-violet-600 px-5 py-3 text-sm font-semibold text-white hover:bg-violet-700"
              >
                Add Your First Product
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[700px] text-left">
                <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-400">
                  <tr>
                    <th className="px-6 py-4">Product</th>
                    <th className="px-6 py-4">Category</th>
                    <th className="px-6 py-4">Price</th>
                    <th className="px-6 py-4">Stock</th>
                    <th className="px-6 py-4">Actions</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {currentProducts.map((product) => (
                    <tr
                      key={product._id}
                      className="transition hover:bg-slate-50"
                    >
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          {product.image ? (
                            <img
                              src={product.image}
                              alt={product.name}
                              className="h-12 w-12 rounded-xl object-cover"
                            />
                          ) : (
                            <div className="grid h-12 w-12 place-items-center rounded-xl bg-violet-50 text-xl">
                              📦
                            </div>
                          )}

                          <div className="max-w-48">
                            <p className="font-bold text-slate-700">
                              {product.name}
                            </p>
                            <p className="truncate text-xs text-slate-400">
                              {product.description}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-6 py-4">
                        <span className="rounded-full bg-violet-50 px-3 py-1.5 text-xs font-semibold text-violet-600">
                          {product.category}
                        </span>
                      </td>

                      <td className="whitespace-nowrap px-6 py-4 text-sm font-bold">
                        Rs. {Number(product.price).toLocaleString("en-PK")}
                      </td>

                      <td className="px-6 py-4">
                        <span
                          className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
                            product.stock <= 5
                              ? "bg-orange-50 text-orange-600"
                              : "bg-emerald-50 text-emerald-600"
                          }`}
                        >
                          {product.stock} units
                        </span>
                      </td>

                      <td className="px-6 py-4">
                        <div className="flex gap-2">
                          <button
                            onClick={() => openEditModal(product)}
                            className="grid h-9 w-9 place-items-center rounded-lg bg-violet-50 text-violet-600 transition hover:bg-violet-100"
                            title="Edit"
                          >
                            ✎
                          </button>

                          <button
                            onClick={() => handleDelete(product._id)}
                            className="grid h-9 w-9 place-items-center rounded-lg bg-red-50 text-red-500 transition hover:bg-red-100"
                            title="Delete"
                          >
                            🗑
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {!loading && filteredProducts.length > 0 && (
            <div className="flex flex-col gap-4 border-t border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between md:px-6">
              <p className="text-sm text-slate-500">
                Showing {indexOfFirstProduct + 1} -{" "}
                {Math.min(indexOfLastProduct, filteredProducts.length)} of{" "}
                {filteredProducts.length} products
              </p>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={safeCurrentPage === 1}
                  onClick={() =>
                    setCurrentPage((page) => Math.max(page - 1, 1))
                  }
                  className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Previous
                </button>

                <span className="min-w-24 text-center text-sm font-semibold text-slate-600">
                  Page {safeCurrentPage} of {totalPages}
                </span>

                <button
                  type="button"
                  disabled={safeCurrentPage >= totalPages}
                  onClick={() =>
                    setCurrentPage((page) => Math.min(page + 1, totalPages))
                  }
                  className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </section>
      </main>

      {/* ADD / EDIT MODAL */}
      {showModal && (
        <div
          onClick={() => !saving && setShowModal(false)}
          className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-slate-950/60 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="my-auto w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl"
          >
            <div className="mb-6 flex items-start justify-between">
              <div>
                <h2 className="text-xl font-extrabold">
                  {editingId ? "Edit Product" : "Add New Product"}
                </h2>

                <p className="mt-1 text-sm text-slate-400">
                  Enter your product details below
                </p>
              </div>

              <button
                disabled={saving}
                onClick={() => setShowModal(false)}
                className="grid h-9 w-9 place-items-center rounded-lg bg-slate-100 text-xl text-slate-500 hover:bg-slate-200"
              >
                ×
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="mb-2 block text-sm font-semibold">
                  Product Name
                </label>
                <input
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  placeholder="Enter product name"
                  required
                  minLength={2}
                  maxLength={80}
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-violet-500 focus:ring-4 focus:ring-violet-100"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold">
                  Description
                </label>
                <textarea
                  name="description"
                  value={form.description}
                  onChange={handleChange}
                  placeholder="Write product description"
                  required
                  minLength={5}
                  maxLength={500}
                  rows="3"
                  className="w-full resize-y rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-violet-500 focus:ring-4 focus:ring-violet-100"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="mb-2 block text-sm font-semibold">
                    Price (Rs.)
                  </label>
                  <input
                    type="number"
                    name="price"
                    value={form.price}
                    onChange={handleChange}
                    placeholder="150000"
                    min="0"
                    step="0.01"
                    required
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-violet-500 focus:ring-4 focus:ring-violet-100"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold">
                    Stock
                  </label>
                  <input
                    type="number"
                    name="stock"
                    value={form.stock}
                    onChange={handleChange}
                    placeholder="10"
                    min="0"
                    step="1"
                    required
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-violet-500 focus:ring-4 focus:ring-violet-100"
                  />
                </div>
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold">
                  Category
                </label>
                <input
                  name="category"
                  value={form.category}
                  onChange={handleChange}
                  placeholder="Electronics"
                  required
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-violet-500 focus:ring-4 focus:ring-violet-100"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold">
                  Product Image
                </label>

                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  disabled={imageUploading}
                  className="w-full rounded-xl border border-slate-200 p-3 text-sm"
                />

                {imageUploading && (
                  <p className="mt-2 text-sm text-violet-600">
                    Uploading image...
                  </p>
                )}

                {form.image && (
                  <img
                    src={form.image}
                    alt="Product preview"
                    className="mt-3 h-24 w-24 rounded-xl object-cover"
                  />
                )}
              </div>

              <div className="flex justify-end gap-3 border-t border-slate-100 pt-5">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => setShowModal(false)}
                  className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving || imageUploading}
                  className="rounded-xl bg-violet-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {saving
                    ? "Saving..."
                    : imageUploading
                      ? "Uploading image..."
                      : editingId
                      ? "Update Product"
                      : "Create Product"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      <ToastContainer position="top-right" autoClose={3000} theme="dark" />
    </div>
  );
}

export default App;
