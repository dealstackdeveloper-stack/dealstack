
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import ProtectedRoute from "@/components/ProtectedRoute";
import { supabase } from "@/lib/supabase";

type OrderProduct = {
  id?: number | string;
  slug?: string;
  title?: string;
  name?: string;
  image?: string;
  price?: number | string;
  quantity?: number | string;
  category?: string;
};

type Order = {
  id: number;
  customer_name: string | null;
  customer_email: string | null;
  customer_phone: string | null;
  products: OrderProduct[] | null;
  total_price: number | string | null;
  status: string | null;
  created_at: string | null;
};

const STATUSES = ["Pending", "Processing", "Shipped", "Delivered", "Cancelled"];

const money = (value: number | string | null | undefined) =>
  `₹${Number(value || 0).toLocaleString("en-IN")}`;

const orderNumber = (id: number) => `DS${String(id).padStart(4, "0")}`;

function statusStyle(status: string) {
  switch (status) {
    case "Delivered":
      return "border-green-800 bg-green-950 text-green-300";
    case "Shipped":
      return "border-blue-800 bg-blue-950 text-blue-300";
    case "Processing":
      return "border-yellow-800 bg-yellow-950 text-yellow-300";
    case "Cancelled":
      return "border-red-800 bg-red-950 text-red-300";
    default:
      return "border-gray-700 bg-gray-800 text-gray-300";
  }
}

export default function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updatingId, setUpdatingId] = useState<number | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [dateFilter, setDateFilter] = useState("All");

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    setError("");

    const { data, error } = await supabase
      .from("orders")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Error fetching orders:", error);
      setError(error.message);
    } else {
      setOrders((data || []) as Order[]);
    }

    setLoading(false);
  }, []);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  async function updateOrderStatus(orderId: number, newStatus: string) {
    const previous = orders.find((order) => order.id === orderId)?.status;
    setUpdatingId(orderId);
    setError("");

    const { error } = await supabase
      .from("orders")
      .update({ status: newStatus })
      .eq("id", orderId);

    if (error) {
      console.error("Status update failed:", error);
      setError(`Could not update order #${orderId}: ${error.message}`);
    } else {
      setOrders((current) =>
        current.map((order) =>
          order.id === orderId ? { ...order, status: newStatus } : order
        )
      );
    }

    setUpdatingId(null);
  }

  const filteredOrders = useMemo(() => {
    const term = search.trim().toLowerCase();
    const now = new Date();

    return orders.filter((order) => {
      const matchesSearch =
        !term ||
        String(order.id).includes(term) ||
        orderNumber(order.id).toLowerCase().includes(term) ||
        (order.customer_name || "").toLowerCase().includes(term) ||
        (order.customer_email || "").toLowerCase().includes(term) ||
        (order.customer_phone || "").toLowerCase().includes(term) ||
        (order.products || []).some((product) =>
          (product.title || product.name || "").toLowerCase().includes(term)
        );

      const matchesStatus =
        statusFilter === "All" || (order.status || "Pending") === statusFilter;

      const orderDate = order.created_at ? new Date(order.created_at) : null;
      let matchesDate = true;

      if (dateFilter === "Today" && orderDate) {
        matchesDate = orderDate.toDateString() === now.toDateString();
      } else if (dateFilter === "7 days" && orderDate) {
        matchesDate = now.getTime() - orderDate.getTime() <= 7 * 86400000;
      } else if (dateFilter === "30 days" && orderDate) {
        matchesDate = now.getTime() - orderDate.getTime() <= 30 * 86400000;
      }

      return matchesSearch && matchesStatus && matchesDate;
    });
  }, [orders, search, statusFilter, dateFilter]);

  const count = (status: string) =>
    orders.filter((order) => (order.status || "Pending") === status).length;

  const totalRevenue = orders
    .filter((order) => order.status !== "Cancelled")
    .reduce((sum, order) => sum + Number(order.total_price || 0), 0);

  return (
    <ProtectedRoute>
      <main className="min-h-screen bg-black px-4 py-6 text-white sm:px-8 lg:px-10">
        <div className="mx-auto max-w-[1600px]">
          <Link
            href="/admin"
            className="inline-flex rounded-lg border border-gray-700 bg-gray-900 px-4 py-2 text-sm font-semibold text-white hover:border-yellow-400 hover:text-yellow-400"
          >
            ← Back to Admin Dashboard
          </Link>

          <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-3xl font-extrabold sm:text-4xl">
                Orders Management
              </h1>
              <p className="mt-2 text-gray-400">
                View products, track payments and manage customer orders.
              </p>
            </div>

            <button
              onClick={fetchOrders}
              disabled={loading}
              className="rounded-lg border border-gray-700 bg-gray-900 px-4 py-2 text-sm font-semibold hover:border-yellow-400 disabled:opacity-50"
            >
              ↻ Refresh Orders
            </button>
          </div>

          <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
            {[
              { label: "Total Orders", value: orders.length, color: "text-white" },
              { label: "Pending", value: count("Pending"), color: "text-gray-300" },
              { label: "Processing", value: count("Processing"), color: "text-yellow-400" },
              { label: "Shipped", value: count("Shipped"), color: "text-blue-400" },
              { label: "Delivered", value: count("Delivered"), color: "text-green-400" },
              { label: "Order Value", value: money(totalRevenue), color: "text-yellow-400" },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-2xl border border-gray-800 bg-gray-900 p-5"
              >
                <p className="text-sm text-gray-400">{item.label}</p>
                <p className={`mt-3 text-2xl font-bold ${item.color}`}>
                  {item.value}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-8 rounded-2xl border border-gray-800 bg-gray-900 p-4 sm:p-5">
            <div className="grid gap-3 md:grid-cols-[1fr_190px_160px]">
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search order ID, customer, phone, email or product..."
                className="w-full rounded-lg border border-gray-700 bg-black px-4 py-3 text-sm text-white outline-none placeholder:text-gray-500 focus:border-yellow-400"
              />

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="rounded-lg border border-gray-700 bg-black px-4 py-3 text-sm text-white outline-none focus:border-yellow-400"
              >
                <option value="All">All statuses</option>
                {STATUSES.map((status) => (
                  <option key={status} value={status}>{status}</option>
                ))}
              </select>

              <select
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
                className="rounded-lg border border-gray-700 bg-black px-4 py-3 text-sm text-white outline-none focus:border-yellow-400"
              >
                <option value="All">All dates</option>
                <option value="Today">Today</option>
                <option value="7 days">Last 7 days</option>
                <option value="30 days">Last 30 days</option>
              </select>
            </div>

            <div className="mt-4 flex flex-wrap justify-between gap-2 text-sm text-gray-400">
              <span>Showing {filteredOrders.length} of {orders.length} orders</span>
              <button
                onClick={() => {
                  setSearch("");
                  setStatusFilter("All");
                  setDateFilter("All");
                }}
                className="text-yellow-400 hover:text-yellow-300"
              >
                Clear filters
              </button>
            </div>
          </div>

          {error && (
            <div className="mt-5 rounded-xl border border-red-900 bg-red-950/50 p-4 text-sm text-red-300">
              {error}
            </div>
          )}

          {loading ? (
            <div className="mt-6 rounded-2xl border border-gray-800 bg-gray-900 p-10 text-center text-gray-400">
              Loading orders...
            </div>
          ) : filteredOrders.length === 0 ? (
            <div className="mt-6 rounded-2xl border border-gray-800 bg-gray-900 p-10 text-center">
              <p className="text-lg font-semibold">No orders found</p>
              <p className="mt-2 text-sm text-gray-400">
                Try changing your search or filters.
              </p>
            </div>
          ) : (
            <div className="mt-6 space-y-4">
              {filteredOrders.map((order) => {
                const products = order.products || [];
                const itemCount = products.reduce(
                  (sum, product) => sum + Number(product.quantity || 0),
                  0
                );

                return (
                  <article
                    key={order.id}
                    className="overflow-hidden rounded-2xl border border-gray-800 bg-gray-900"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-4 border-b border-gray-800 px-5 py-4">
                      <div>
                        <Link
                          href={`/admin/orders/${order.id}`}
                          className="text-lg font-bold text-yellow-400 hover:underline"
                        >
                          #{orderNumber(order.id)}
                        </Link>
                        <p className="mt-1 text-xs text-gray-500">
                          {order.created_at
                            ? new Date(order.created_at).toLocaleString("en-IN")
                            : "Date unavailable"}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-3">
                        <span className={`rounded-full border px-3 py-1.5 text-xs font-semibold ${statusStyle(order.status || "Pending")}`}>
                          {order.status || "Pending"}
                        </span>
                        <Link
                          href={`/admin/orders/${order.id}`}
                          className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold hover:bg-blue-500"
                        >
                          Manage Order →
                        </Link>
                      </div>
                    </div>

                    <div className="grid gap-5 p-5 lg:grid-cols-[1fr_270px]">
                      <div className="min-w-0">
                        <div className="mb-4">
                          <p className="font-semibold">{order.customer_name || "Customer name unavailable"}</p>
                          <p className="mt-1 text-sm text-gray-400">{order.customer_email || "—"}</p>
                          <p className="mt-1 text-sm text-gray-400">{order.customer_phone || "—"}</p>
                        </div>

                        <div className="space-y-3">
                          {products.length === 0 ? (
                            <p className="text-sm text-gray-500">No product details saved for this order.</p>
                          ) : products.map((product, index) => (
                            <div
                              key={`${product.id ?? product.slug ?? "item"}-${index}`}
                              className="flex items-center gap-4 rounded-xl border border-gray-800 bg-black/40 p-3"
                            >
                              <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-lg border border-gray-800 bg-gray-800">
                                {product.image ? (
                                  <Image
                                    src={product.image}
                                    alt={product.title || "Order product"}
                                    fill
                                    sizes="64px"
                                    className="object-contain p-1"
                                  />
                                ) : (
                                  <div className="flex h-full items-center justify-center text-xs text-gray-500">
                                    No image
                                  </div>
                                )}
                              </div>

                              <div className="min-w-0 flex-1">
                                <p className="truncate font-semibold">
                                  {product.title || product.name || "Product"}
                                </p>
                                <p className="mt-1 text-xs text-gray-500">
                                  {product.category || "Product"} · Qty: {Number(product.quantity || 0)}
                                </p>
                                <p className="mt-1 text-sm text-gray-300">
                                  {money(product.price)} each
                                </p>
                              </div>

                              <p className="whitespace-nowrap text-sm font-semibold">
                                {money(Number(product.price || 0) * Number(product.quantity || 0))}
                              </p>
                            </div>
                          ))}
                        </div>

                        <p className="mt-3 text-xs text-gray-500">
                          {itemCount} {itemCount === 1 ? "item" : "items"} in this order
                        </p>
                      </div>

                      <div className="flex flex-col justify-between gap-5 border-t border-gray-800 pt-5 lg:border-l lg:border-t-0 lg:pl-5 lg:pt-0">
                        <div>
                          <p className="text-sm text-gray-400">Order Total</p>
                          <p className="mt-1 text-2xl font-extrabold text-yellow-400">
                            {money(order.total_price)}
                          </p>
                        </div>

                        <div>
                          <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-gray-500">
                            Update order status
                          </label>
                          <select
                            value={order.status || "Pending"}
                            disabled={updatingId === order.id}
                            onChange={(e) => updateOrderStatus(order.id, e.target.value)}
                            className="w-full rounded-lg border border-gray-700 bg-black px-3 py-3 text-sm text-white outline-none focus:border-yellow-400 disabled:opacity-50"
                          >
                            {STATUSES.map((status) => (
                              <option key={status} value={status}>{status}</option>
                            ))}
                          </select>
                          {updatingId === order.id && (
                            <p className="mt-2 text-xs text-yellow-400">Saving status...</p>
                          )}
                        </div>

                        <Link
                          href={`/admin/orders/${order.id}`}
                          className="rounded-lg border border-gray-700 px-4 py-3 text-center text-sm font-semibold hover:border-yellow-400 hover:text-yellow-400"
                        >
                          View Full Order Details
                        </Link>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </main>
    </ProtectedRoute>
  );
}
