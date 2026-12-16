
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import ProtectedRoute from "@/components/ProtectedRoute";
import { supabase } from "@/lib/supabase";

type Customer = {
  id: string;
  name: string;
  email: string;
  createdAt: string;
  emailVerified: boolean;
  orders: number;
  totalSpent: number;
};

const currency = (value: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(value);

export default function CustomersPage() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [verificationFilter, setVerificationFilter] = useState("all");
  const [orderFilter, setOrderFilter] = useState("all");

  const loadCustomers = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const {
        data: { session },
        error: sessionError,
      } = await supabase.auth.getSession();

      if (sessionError || !session) {
        throw new Error(
          "Your session has expired. Please sign in again."
        );
      }

      const response = await fetch("/api/admin/customers", {
        method: "GET",
        headers: {
          Authorization: `Bearer ${session.access_token}`,
          Accept: "application/json",
        },
        cache: "no-store",
      });

      const responseText = await response.text();

      let result: {
        customers?: Customer[];
        error?: string;
      };

      try {
        result = JSON.parse(responseText);
      } catch {
        throw new Error(
          `Invalid API response. HTTP ${response.status}. Check your API route.`
        );
      }

      if (!response.ok) {
        throw new Error(
          result.error || "Unable to load customers."
        );
      }

      if (!Array.isArray(result.customers)) {
        throw new Error("Invalid customer data received.");
      }

      setCustomers(result.customers);
    } catch (err) {
      console.error("Customer loading failed:", err);

      setError(
        err instanceof Error
          ? err.message
          : "An unexpected error occurred."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadCustomers();
  }, [loadCustomers]);

  // Filter customers
  const filteredCustomers = useMemo(() => {
    return customers.filter((customer) => {
      const query = search.trim().toLowerCase();

      const matchesSearch =
        !query ||
        customer.name.toLowerCase().includes(query) ||
        customer.email.toLowerCase().includes(query) ||
        customer.id.toLowerCase().includes(query);

      const matchesVerification =
        verificationFilter === "all" ||
        (verificationFilter === "verified" && customer.emailVerified) ||
        (verificationFilter === "unverified" && !customer.emailVerified);

      const matchesOrders =
        orderFilter === "all" ||
        (orderFilter === "ordered" && customer.orders > 0) ||
        (orderFilter === "no-orders" && customer.orders === 0);

      return (
        matchesSearch &&
        matchesVerification &&
        matchesOrders
      );
    });
  }, [customers, search, verificationFilter, orderFilter]);

  // Summary calculations
  const verifiedCount = customers.filter(
    (customer) => customer.emailVerified
  ).length;

  const unverifiedCount = customers.length - verifiedCount;

  const activeCustomers = customers.filter(
    (customer) => customer.orders > 0
  ).length;

  const totalOrders = customers.reduce(
    (sum, customer) => sum + customer.orders,
    0
  );

  const totalSpending = customers.reduce(
    (sum, customer) => sum + customer.totalSpent,
    0
  );

  const summaryCards = [
    {
      label: "Total Registered",
      value: customers.length,
      detail: "All Auth accounts",
      color: "text-white",
    },
    {
      label: "Verified Customers",
      value: verifiedCount,
      detail: "Email confirmed",
      color: "text-green-400",
    },
    {
      label: "Unverified Users",
      value: unverifiedCount,
      detail: "Email not confirmed",
      color: "text-yellow-400",
    },
    {
      label: "Active Customers",
      value: activeCustomers,
      detail: "Customers with orders",
      color: "text-blue-400",
    },
  ];

  const selectClass =
    "w-full rounded-xl border border-gray-700 bg-gray-950 px-4 py-3 text-sm text-white outline-none focus:border-yellow-400";

  return (
    <ProtectedRoute>
      <main className="min-h-screen bg-black px-4 py-8 text-white sm:px-8 sm:py-10">
        <div className="mx-auto max-w-7xl">

          {/* Header */}
          <div className="mb-10">
            <Link
              href="/admin"
              className="mb-8 inline-flex items-center gap-2 rounded-xl border border-gray-700 bg-gray-900 px-5 py-3 font-semibold transition hover:border-yellow-400 hover:text-yellow-400"
            >
              ← Back to Admin Dashboard
            </Link>

            <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
              <div>
                <p className="mb-3 font-medium text-yellow-400">
                  DEALSTACK ADMIN
                </p>

                <h1 className="text-3xl font-extrabold sm:text-5xl">
                  Customers Management
                </h1>

                <p className="mt-4 text-gray-400">
                  Manage registered customers, orders and customer activity.
                </p>
              </div>

              <button
                type="button"
                onClick={() => void loadCustomers()}
                disabled={loading}
                className="rounded-xl bg-yellow-400 px-5 py-3 font-bold text-black transition hover:bg-yellow-300 disabled:opacity-50"
              >
                {loading ? "Refreshing..." : "↻ Refresh Customers"}
              </button>
            </div>
          </div>

          {/* Error */}
          {error && (
            <div
              role="alert"
              className="mb-6 rounded-xl border border-red-800 bg-red-950/40 p-5 text-red-300"
            >
              <p className="font-bold">Unable to load customers</p>
              <p className="mt-2 text-sm">{error}</p>

              <button
                type="button"
                onClick={() => void loadCustomers()}
                className="mt-3 font-semibold underline"
              >
                Try again
              </button>
            </div>
          )}

          {/* Summary Cards */}
          <section className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {summaryCards.map((card) => (
              <div
                key={card.label}
                className="rounded-2xl border border-gray-800 bg-gray-900 p-5"
              >
                <p className="text-sm text-gray-400">
                  {card.label}
                </p>

                <p className={`mt-3 text-3xl font-extrabold ${card.color}`}>
                  {loading ? "—" : card.value.toLocaleString("en-IN")}
                </p>

                <p className="mt-2 text-xs text-gray-500">
                  {card.detail}
                </p>
              </div>
            ))}
          </section>

          {/* Sales Summary */}
          <section className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-gray-800 bg-gray-900 p-5">
              <p className="text-sm text-gray-400">
                Total Customer Orders
              </p>

              <p className="mt-2 text-3xl font-extrabold">
                {loading ? "—" : totalOrders.toLocaleString("en-IN")}
              </p>
            </div>

            <div className="rounded-2xl border border-gray-800 bg-gray-900 p-5">
              <p className="text-sm text-gray-400">
                Total Customer Spending
              </p>

              <p className="mt-2 text-3xl font-extrabold text-yellow-400">
                {loading ? "—" : currency(totalSpending)}
              </p>

              <p className="mt-2 text-xs text-gray-500">
                Paid, completed and delivered orders only.
              </p>
            </div>
          </section>

          {/* Filters */}
          <section className="mb-6 rounded-2xl border border-gray-800 bg-gray-900 p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-bold">Customer Filters</h2>
                <p className="mt-1 text-xs text-gray-400">
                  Search and filter your customer database.
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setVerificationFilter("all");
                  setOrderFilter("all");
                }}
                className="text-sm font-semibold text-yellow-400 hover:text-yellow-300"
              >
                Reset Filters
              </button>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">
              <label>
                <span className="mb-2 block text-xs font-bold uppercase text-gray-400">
                  Search
                </span>

                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Name, email or customer ID"
                  className={selectClass}
                />
              </label>

              <label>
                <span className="mb-2 block text-xs font-bold uppercase text-gray-400">
                  Email Verification
                </span>

                <select
                  value={verificationFilter}
                  onChange={(e) =>
                    setVerificationFilter(e.target.value)
                  }
                  className={selectClass}
                >
                  <option value="all">All Customers</option>
                  <option value="verified">Verified</option>
                  <option value="unverified">Unverified</option>
                </select>
              </label>

              <label>
                <span className="mb-2 block text-xs font-bold uppercase text-gray-400">
                  Order Activity
                </span>

                <select
                  value={orderFilter}
                  onChange={(e) => setOrderFilter(e.target.value)}
                  className={selectClass}
                >
                  <option value="all">All Customers</option>
                  <option value="ordered">With Orders</option>
                  <option value="no-orders">Without Orders</option>
                </select>
              </label>
            </div>
          </section>

          {/* Customer Table */}
          <section className="overflow-hidden rounded-2xl border border-gray-800 bg-gray-900">
            <div className="flex flex-wrap items-center justify-between gap-3 p-5">
              <div>
                <h2 className="text-xl font-extrabold">
                  Registered Customers
                </h2>

                <p className="mt-1 text-sm text-gray-400">
                  Showing {filteredCustomers.length} of {customers.length} customers
                </p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[950px] text-left">
                <thead className="bg-gray-950">
                  <tr>
                    <th className="p-5 text-xs uppercase text-gray-400">
                      Customer ID
                    </th>

                    <th className="p-5 text-xs uppercase text-gray-400">
                      Customer
                    </th>

                    <th className="p-5 text-xs uppercase text-gray-400">
                      Verification
                    </th>

                    <th className="p-5 text-xs uppercase text-gray-400">
                      Orders
                    </th>

                    <th className="p-5 text-xs uppercase text-gray-400">
                      Total Spending
                    </th>

                    <th className="p-5 text-xs uppercase text-gray-400">
                      Registered
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={6} className="p-10 text-center text-gray-400">
                        Loading customers...
                      </td>
                    </tr>
                  ) : error ? (
                    <tr>
                      <td colSpan={6} className="p-10 text-center text-gray-400">
                        Customer data unavailable.
                      </td>
                    </tr>
                  ) : filteredCustomers.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="p-10 text-center text-gray-400">
                        No customers match your filters.
                      </td>
                    </tr>
                  ) : (
                    filteredCustomers.map((customer) => (
                      <tr
                        key={customer.id}
                        className="border-t border-gray-800 transition hover:bg-gray-800/50"
                      >
                        <td className="p-5 font-mono text-sm text-gray-400">
                          {customer.id.slice(0, 8).toUpperCase()}
                        </td>

                        <td className="p-5">
                          <p className="font-semibold text-white">
                            {customer.name}
                          </p>

                          <p className="mt-1 text-sm text-gray-400">
                            {customer.email || "No email"}
                          </p>
                        </td>

                        <td className="p-5">
                          <span
                            className={`rounded-full border px-3 py-1 text-xs font-bold ${
                              customer.emailVerified
                                ? "border-green-500/20 bg-green-500/10 text-green-400"
                                : "border-yellow-500/20 bg-yellow-500/10 text-yellow-400"
                            }`}
                          >
                            {customer.emailVerified
                              ? "Verified"
                              : "Unverified"}
                          </span>
                        </td>

                        <td className="p-5 font-bold text-white">
                          {customer.orders}
                        </td>

                        <td className="p-5 font-semibold text-yellow-400">
                          {currency(customer.totalSpent)}
                        </td>

                        <td className="p-5 text-sm text-gray-400">
                          {new Date(customer.createdAt).toLocaleDateString(
                            "en-IN",
                            {
                              day: "2-digit",
                              month: "short",
                              year: "numeric",
                            }
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>

          <footer className="mt-6 text-sm text-gray-500">
            Customer information is retrieved from Supabase Authentication.
            Order counts use customer user IDs with email fallback for
            orders without user IDs.
          </footer>

        </div>
      </main>
    </ProtectedRoute>
  );
}
