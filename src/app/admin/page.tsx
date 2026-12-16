
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import ProtectedRoute from "@/components/ProtectedRoute";
import { supabase } from "@/lib/supabase";

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  BarChart,
  Bar,
} from "recharts";

type Order = {
  id: number | string;
  customer_name?: string | null;
  customer_email?: string | null;
  total_price: number | string | null;
  status: string | null;
  created_at: string;
};

const successfulStatuses = ["paid", "completed", "delivered"];

const currency = (amount: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);

const amount = (value: number | string | null) =>
  Number(value ?? 0) || 0;

const normalizeStatus = (status: string | null) =>
  String(status ?? "unknown").trim().toLowerCase();

const formatStatus = (status: string) =>
  status.charAt(0).toUpperCase() + status.slice(1);

const statusStyles = (status: string) => {
  if (["paid", "completed", "delivered"].includes(status)) {
    return "bg-green-500/10 text-green-400 border-green-500/20";
  }

  if (["cancelled", "failed", "refunded"].includes(status)) {
    return "bg-red-500/10 text-red-400 border-red-500/20";
  }

  if (["pending", "processing"].includes(status)) {
    return "bg-yellow-500/10 text-yellow-400 border-yellow-500/20";
  }

  return "bg-gray-800 text-gray-300 border-gray-700";
};

export default function AdminDashboard() {
  const currentYear = new Date().getFullYear();

  const [orders, setOrders] = useState<Order[]>([]);
  const [totalProducts, setTotalProducts] = useState(0);

  const [selectedYear, setSelectedYear] = useState(
    String(currentYear)
  );

  const [selectedMonth, setSelectedMonth] = useState("all");
  const [selectedStatus, setSelectedStatus] = useState("all");

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  // Load dashboard data
  const loadDashboard = useCallback(async (manual = false) => {
    if (manual) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    setErrorMessage("");

    try {
      const [productsResult, ordersResult] = await Promise.all([
        supabase
          .from("products")
          .select("id", { count: "exact", head: true }),

        supabase
          .from("orders")
          .select(
            "id, customer_name, customer_email, total_price, status, created_at"
          )
          .order("created_at", { ascending: false }),
      ]);

      if (productsResult.error) {
        throw new Error(`Products: ${productsResult.error.message}`);
      }

      if (ordersResult.error) {
        throw new Error(`Orders: ${ordersResult.error.message}`);
      }

      setTotalProducts(productsResult.count ?? 0);
      setOrders((ordersResult.data ?? []) as Order[]);
    } catch (error) {
      console.error("Dashboard loading failed:", error);

      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Unable to load dashboard data."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  // Available years
  const years = useMemo(() => {
    const available = new Set(
      orders
        .map((order) => new Date(order.created_at).getFullYear())
        .filter((year) => Number.isFinite(year))
    );

    available.add(currentYear);

    return Array.from(available).sort((a, b) => b - a);
  }, [orders, currentYear]);

  // Filter by year and month
  const periodOrders = useMemo(() => {
    return orders.filter((order) => {
      const date = new Date(order.created_at);

      if (Number.isNaN(date.getTime())) return false;

      if (date.getFullYear() !== Number(selectedYear)) {
        return false;
      }

      if (
        selectedMonth !== "all" &&
        date.getMonth() !== Number(selectedMonth)
      ) {
        return false;
      }

      return true;
    });
  }, [orders, selectedYear, selectedMonth]);

  // Apply status filter
  const filteredOrders = useMemo(() => {
    if (selectedStatus === "all") return periodOrders;

    return periodOrders.filter(
      (order) => normalizeStatus(order.status) === selectedStatus
    );
  }, [periodOrders, selectedStatus]);

  // Successful orders for revenue
  const successfulOrders = useMemo(
    () =>
      filteredOrders.filter((order) =>
        successfulStatuses.includes(normalizeStatus(order.status))
      ),
    [filteredOrders]
  );

  const revenue = successfulOrders.reduce(
    (sum, order) => sum + amount(order.total_price),
    0
  );

  const customerCount = new Set(
    filteredOrders
      .map((order) => order.customer_email?.trim().toLowerCase())
      .filter(Boolean)
  ).size;

  const averageOrderValue =
    successfulOrders.length > 0
      ? revenue / successfulOrders.length
      : 0;

  // Order status statistics
  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = {};

    filteredOrders.forEach((order) => {
      const status = normalizeStatus(order.status);
      counts[status] = (counts[status] ?? 0) + 1;
    });

    return Object.entries(counts)
      .map(([status, count]) => ({
        status: formatStatus(status),
        count,
      }))
      .sort((a, b) => b.count - a.count);
  }, [filteredOrders]);

  // Monthly / daily revenue chart
  const chartData = useMemo(() => {
    const daily = selectedMonth !== "all";

    const count = daily
      ? new Date(
          Number(selectedYear),
          Number(selectedMonth) + 1,
          0
        ).getDate()
      : 12;

    const totals = new Map<
      number,
      { revenue: number; orders: number }
    >();

    successfulOrders.forEach((order) => {
      const date = new Date(order.created_at);
      const key = daily ? date.getDate() : date.getMonth() + 1;

      const previous = totals.get(key) ?? {
        revenue: 0,
        orders: 0,
      };

      totals.set(key, {
        revenue: previous.revenue + amount(order.total_price),
        orders: previous.orders + 1,
      });
    });

    return Array.from({ length: count }, (_, index) => {
      const key = index + 1;

      const date = daily
        ? new Date(
            Number(selectedYear),
            Number(selectedMonth),
            key
          )
        : new Date(Number(selectedYear), key - 1, 1);

      const data = totals.get(key);

      return {
        label: daily
          ? String(key)
          : date.toLocaleDateString("en-IN", {
              month: "short",
            }),
        revenue: data?.revenue ?? 0,
        orders: data?.orders ?? 0,
      };
    });
  }, [successfulOrders, selectedYear, selectedMonth]);

  const recentOrders = filteredOrders.slice(0, 10);

  const pendingCount = filteredOrders.filter((order) =>
    ["pending", "processing"].includes(normalizeStatus(order.status))
  ).length;

  const completedCount = filteredOrders.filter((order) =>
    ["completed", "delivered"].includes(normalizeStatus(order.status))
  ).length;

  const monthName =
    selectedMonth === "all"
      ? "Full Year"
      : new Date(
          Number(selectedYear),
          Number(selectedMonth)
        ).toLocaleDateString("en-IN", {
          month: "long",
        });

  // KPI cards
  const statCards = [
    {
      label: "Total Revenue",
      value: currency(revenue),
      detail: `${successfulOrders.length} successful orders`,
      icon: "₹",
      accent: "bg-yellow-400/10 text-yellow-400",
    },
    {
      label: "Total Orders",
      value: filteredOrders.length.toLocaleString("en-IN"),
      detail: "Orders in selected period",
      icon: "#",
      accent: "bg-blue-500/10 text-blue-400",
    },
    {
      label: "Customers",
      value: customerCount.toLocaleString("en-IN"),
      detail: "Unique customers with orders",
      icon: "U",
      accent: "bg-indigo-500/10 text-indigo-400",
    },
    {
      label: "Average Order Value",
      value: currency(averageOrderValue),
      detail: "Per successful order",
      icon: "↗",
      accent: "bg-green-500/10 text-green-400",
    },
  ];

  const navItems = [
    { label: "Dashboard", href: "/admin" },
    { label: "Products", href: "/admin/products" },
    { label: "Orders", href: "/admin/orders" },
    { label: "Customers", href: "/admin/customers" },
    { label: "Promotional Banners", href: "/admin/banners" },
    { label: "Referrals & Affiliates", href: "/admin/referrals" },
  ];

  const selectClass =
    "w-full rounded-xl border border-gray-700 bg-gray-950 px-4 py-3 text-sm font-semibold text-white outline-none transition focus:border-yellow-400";

  return (
    <ProtectedRoute>
      <main className="min-h-screen bg-black text-white md:flex">

        {/* Sidebar */}
        <aside className="w-full border-b border-gray-800 bg-gray-950 p-5 md:min-h-screen md:w-64 md:shrink-0 md:border-b-0 md:border-r md:p-6">

          <Link href="/" className="block">
            <h1 className="text-2xl font-extrabold tracking-tight">
              Dealstack<span className="text-yellow-400">.</span>
            </h1>

            <p className="mt-1 text-xs font-medium uppercase tracking-widest text-gray-500">
              Administration
            </p>
          </Link>

          <nav className="mt-8 flex flex-wrap gap-2 md:flex-col">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={`rounded-xl px-4 py-3 text-sm font-semibold transition ${
                  item.href === "/admin"
                    ? "bg-yellow-400 text-black"
                    : "border border-gray-800 bg-gray-900 text-gray-300 hover:border-yellow-400 hover:text-yellow-400"
                }`}
              >
                {item.label}
              </Link>
            ))}

            <Link
              href="/"
              className="mt-2 rounded-xl border border-gray-800 bg-gray-900 px-4 py-3 text-sm font-semibold text-gray-300 transition hover:border-yellow-400 hover:text-yellow-400"
            >
              ← Back to Store
            </Link>
          </nav>

          <div className="mt-12 hidden rounded-2xl border border-gray-800 bg-gray-900 p-4 md:block">
            <p className="text-sm font-bold text-white">
              Dealstack Admin
            </p>

            <p className="mt-1 text-xs text-gray-400">
              Manage your ecommerce operations from one place.
            </p>
          </div>
        </aside>

        {/* Main Dashboard */}
        <section className="min-w-0 flex-1 p-5 md:p-8 lg:p-10">

          {/* Header */}
          <header className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-sm font-semibold text-yellow-400">
                STORE MANAGEMENT
              </p>

              <h2 className="mt-1 text-3xl font-extrabold tracking-tight">
                Dashboard
              </h2>

              <p className="mt-2 text-sm text-gray-400">
                Your business performance at a glance.
              </p>
            </div>

            <button
              type="button"
              onClick={() => void loadDashboard(true)}
              disabled={loading || refreshing}
              className="rounded-xl bg-yellow-400 px-5 py-3 text-sm font-bold text-black shadow-sm transition hover:bg-yellow-300 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {refreshing ? "Refreshing..." : "↻ Refresh"}
            </button>
          </header>

          {/* Error */}
          {errorMessage && (
            <div
              role="alert"
              className="mt-6 rounded-xl border border-red-800 bg-red-950/40 p-4 text-sm text-red-300"
            >
              <strong>Dashboard error:</strong>
              <p className="mt-2 break-words">{errorMessage}</p>
              <p className="mt-2 text-gray-400">
                Check your Supabase table names, columns and RLS policies.
              </p>
            </div>
          )}

          {/* Filters */}
          <section className="mt-8 rounded-2xl border border-gray-800 bg-gray-900 p-5 shadow-sm sm:p-6">

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-bold text-white">
                  Analytics Filters
                </h3>

                <p className="mt-1 text-xs text-gray-400">
                  Select a period and order status.
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  setSelectedYear(String(currentYear));
                  setSelectedMonth("all");
                  setSelectedStatus("all");
                }}
                className="text-sm font-semibold text-yellow-400 transition hover:text-yellow-300"
              >
                Reset filters
              </button>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">

              <label className="block">
                <span className="mb-2 block text-xs font-bold uppercase tracking-wide text-gray-400">
                  Year
                </span>

                <select
                  value={selectedYear}
                  onChange={(e) => setSelectedYear(e.target.value)}
                  className={selectClass}
                >
                  {years.map((year) => (
                    <option key={year} value={year}>
                      {year}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="mb-2 block text-xs font-bold uppercase tracking-wide text-gray-400">
                  Month
                </span>

                <select
                  value={selectedMonth}
                  onChange={(e) => setSelectedMonth(e.target.value)}
                  className={selectClass}
                >
                  <option value="all">All Months</option>

                  {Array.from({ length: 12 }, (_, i) => (
                    <option key={i} value={i}>
                      {new Date(2026, i).toLocaleDateString(
                        "en-IN",
                        { month: "long" }
                      )}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="mb-2 block text-xs font-bold uppercase tracking-wide text-gray-400">
                  Order Status
                </span>

                <select
                  value={selectedStatus}
                  onChange={(e) => setSelectedStatus(e.target.value)}
                  className={selectClass}
                >
                  <option value="all">All Statuses</option>

                  {Array.from(
                    new Set(
                      orders.map((order) =>
                        normalizeStatus(order.status)
                      )
                    )
                  )
                    .sort()
                    .map((status) => (
                      <option key={status} value={status}>
                        {formatStatus(status)}
                      </option>
                    ))}
                </select>
              </label>
            </div>
          </section>

          {/* Performance Overview */}
          <section className="mt-8">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-lg font-extrabold">
                Performance Overview
              </h3>

              <span className="rounded-full border border-yellow-500/20 bg-yellow-400/10 px-3 py-1 text-xs font-bold text-yellow-400">
                {monthName} {selectedYear}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {statCards.map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-2xl border border-gray-800 bg-gray-900 p-5 shadow-sm transition hover:border-yellow-500/50"
                >
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-semibold text-gray-400">
                      {stat.label}
                    </p>

                    <span
                      className={`flex h-10 w-10 items-center justify-center rounded-xl text-lg font-bold ${stat.accent}`}
                    >
                      {stat.icon}
                    </span>
                  </div>

                  <p className="mt-5 break-words text-2xl font-extrabold tracking-tight sm:text-3xl">
                    {loading ? "..." : stat.value}
                  </p>

                  <p className="mt-2 text-xs text-gray-500">
                    {stat.detail}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* Secondary Metrics */}
          <section className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">

            <div className="rounded-2xl border border-gray-800 bg-gray-900 p-5">
              <p className="text-sm text-gray-400">
                Total Products
              </p>

              <p className="mt-2 text-2xl font-extrabold">
                {loading
                  ? "..."
                  : totalProducts.toLocaleString("en-IN")}
              </p>

              <Link
                href="/admin/products"
                className="mt-2 inline-block text-xs font-bold text-yellow-400 hover:text-yellow-300"
              >
                Manage Products →
              </Link>
            </div>

            <div className="rounded-2xl border border-yellow-500/20 bg-yellow-500/5 p-5">
              <p className="text-sm text-yellow-400">
                Pending / Processing
              </p>

              <p className="mt-2 text-2xl font-extrabold text-white">
                {loading ? "..." : pendingCount}
              </p>

              <Link
                href="/admin/orders"
                className="mt-2 inline-block text-xs font-bold text-yellow-400 hover:text-yellow-300"
              >
                Review Orders →
              </Link>
            </div>

            <div className="rounded-2xl border border-green-800 bg-green-950/20 p-5">
              <p className="text-sm text-green-400">
                Completed / Delivered
              </p>

              <p className="mt-2 text-2xl font-extrabold text-white">
                {loading ? "..." : completedCount}
              </p>

              <Link
                href="/admin/orders"
                className="mt-2 inline-block text-xs font-bold text-green-400 hover:text-green-300"
              >
                View Orders →
              </Link>
            </div>
          </section>

          {/* Revenue Analytics */}
          <section className="mt-8 rounded-2xl border border-gray-800 bg-gray-900 p-5 shadow-sm sm:p-7">

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-xl font-extrabold">
                  Revenue Analytics
                </h3>

                <p className="mt-1 text-sm text-gray-400">
                  {selectedMonth === "all"
                    ? `Monthly revenue for ${selectedYear}`
                    : `Daily revenue for ${monthName} ${selectedYear}`}
                </p>
              </div>

              <span className="rounded-lg border border-yellow-500/20 bg-yellow-400/10 px-3 py-2 text-sm font-bold text-yellow-400">
                {currency(revenue)}
              </span>
            </div>

            <div className="mt-8 h-[300px] w-full">
              {loading ? (
                <div className="flex h-full items-center justify-center text-gray-400">
                  Loading analytics...
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={chartData}
                    margin={{
                      top: 10,
                      right: 15,
                      left: 5,
                      bottom: 5,
                    }}
                  >
                    <CartesianGrid
                      stroke="#374151"
                      strokeDasharray="4 4"
                    />

                    <XAxis
                      dataKey="label"
                      stroke="#9ca3af"
                      tick={{ fontSize: 12 }}
                    />

                    <YAxis
                      stroke="#9ca3af"
                      width={75}
                      tick={{ fontSize: 11 }}
                      tickFormatter={(value) =>
                        `₹${Number(value).toLocaleString("en-IN")}`
                      }
                    />

                    <Tooltip
                      contentStyle={{
                        borderRadius: "12px",
                        border: "1px solid #374151",
                        backgroundColor: "#111827",
                        color: "#ffffff",
                      }}
                      labelStyle={{ color: "#ffffff" }}
                      itemStyle={{ color: "#facc15" }}
                      formatter={(value) => [
                        currency(Number(value ?? 0)),
                        "Revenue",
                      ]}
                      labelFormatter={(label) =>
                        selectedMonth === "all"
                          ? `${label} ${selectedYear}`
                          : `${label} ${monthName} ${selectedYear}`
                      }
                    />

                    <Line
                      type="monotone"
                      dataKey="revenue"
                      name="Revenue"
                      stroke="#facc15"
                      strokeWidth={3}
                      dot={{
                        r: 3,
                        fill: "#facc15",
                      }}
                      activeDot={{ r: 6 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              )}
            </div>
          </section>

          {/* Order Status Overview */}
          <section className="mt-8 rounded-2xl border border-gray-800 bg-gray-900 p-5 shadow-sm sm:p-7">

            <h3 className="text-xl font-extrabold">
              Order Status Overview
            </h3>

            <p className="mt-1 text-sm text-gray-400">
              Distribution of orders for the selected period.
            </p>

            <div className="mt-6 h-[250px] w-full">
              {loading ? (
                <div className="flex h-full items-center justify-center text-gray-400">
                  Loading orders...
                </div>
              ) : statusCounts.length === 0 ? (
                <div className="flex h-full items-center justify-center text-gray-400">
                  No orders for this selection.
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={statusCounts}>
                    <CartesianGrid
                      stroke="#374151"
                      strokeDasharray="4 4"
                    />

                    <XAxis
                      dataKey="status"
                      stroke="#9ca3af"
                      tick={{ fontSize: 12 }}
                    />

                    <YAxis
                      stroke="#9ca3af"
                      allowDecimals={false}
                    />

                    <Tooltip
                      contentStyle={{
                        borderRadius: "12px",
                        border: "1px solid #374151",
                        backgroundColor: "#111827",
                        color: "#ffffff",
                      }}
                      labelStyle={{ color: "#ffffff" }}
                      itemStyle={{ color: "#facc15" }}
                    />

                    <Bar
                      dataKey="count"
                      name="Orders"
                      fill="#facc15"
                      radius={[6, 6, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </section>

          {/* Recent Orders */}
          <section className="mt-8 overflow-hidden rounded-2xl border border-gray-800 bg-gray-900 shadow-sm">

            <div className="flex flex-wrap items-center justify-between gap-3 p-5 sm:p-7">
              <div>
                <h3 className="text-xl font-extrabold">
                  Recent Orders
                </h3>

                <p className="mt-1 text-sm text-gray-400">
                  Latest orders matching your selected filters.
                </p>
              </div>

              <Link
                href="/admin/orders"
                className="rounded-xl border border-gray-700 bg-gray-800 px-4 py-2 text-sm font-bold text-yellow-400 transition hover:border-yellow-400"
              >
                View All Orders →
              </Link>
            </div>

            {loading ? (
              <p className="p-7 text-sm text-gray-400">
                Loading orders...
              </p>
            ) : recentOrders.length === 0 ? (
              <p className="p-7 text-sm text-gray-400">
                No orders found for the selected filters.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[650px] text-left">

                  <thead className="bg-gray-950 text-xs uppercase tracking-wide text-gray-400">
                    <tr>
                      <th className="px-5 py-4">Order ID</th>
                      <th className="px-5 py-4">Customer</th>
                      <th className="px-5 py-4">Date</th>
                      <th className="px-5 py-4">Amount</th>
                      <th className="px-5 py-4">Status</th>
                    </tr>
                  </thead>

                  <tbody>
                    {recentOrders.map((order) => {
                      const status = normalizeStatus(order.status);

                      return (
                        <tr
                          key={order.id}
                          className="border-t border-gray-800 transition hover:bg-gray-800/50"
                        >
                          <td className="px-5 py-4 font-bold text-yellow-400">
                            #{order.id}
                          </td>

                          <td className="px-5 py-4">
                            <p className="font-semibold text-white">
                              {order.customer_name || "Customer"}
                            </p>

                            <p className="text-xs text-gray-500">
                              {order.customer_email || "No email"}
                            </p>
                          </td>

                          <td className="px-5 py-4 text-sm text-gray-400">
                            {new Date(
                              order.created_at
                            ).toLocaleDateString("en-IN")}
                          </td>

                          <td className="px-5 py-4 font-bold text-white">
                            {currency(amount(order.total_price))}
                          </td>

                          <td className="px-5 py-4">
                            <span
                              className={`rounded-full border px-3 py-1 text-xs font-bold ${statusStyles(status)}`}
                            >
                              {formatStatus(status)}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>

                </table>
              </div>
            )}
          </section>

          {/* Footer */}
          <footer className="mt-10 border-t border-gray-800 py-6 text-center text-xs text-gray-500">
            © {currentYear} Dealstack · Admin Management Panel
          </footer>

        </section>
      </main>
    </ProtectedRoute>
  );
}
