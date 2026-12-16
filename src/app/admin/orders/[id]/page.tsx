
"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import ProtectedRoute from "@/components/ProtectedRoute";
import { supabase } from "@/lib/supabase";
import { jsPDF } from "jspdf";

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
  user_id: string | null;
  customer_name: string | null;
  customer_email: string | null;
  customer_phone: string | null;
  address: string | null;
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

export default function AdminOrderDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const orderId = String(params.id ?? "");

  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updating, setUpdating] = useState(false);

  const loadOrder = useCallback(async () => {
    if (!orderId || !/^\d+$/.test(orderId)) {
      setError("Invalid order ID.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");

    const { data, error } = await supabase
      .from("orders")
      .select(
        "id, user_id, customer_name, customer_email, customer_phone, address, products, total_price, status, created_at"
      )
      .eq("id", orderId)
      .single();

    if (error || !data) {
      console.error("Admin order details error:", error);
      setError(error?.message || "Order not found.");
      setOrder(null);
    } else {
      setOrder(data as Order);
    }

    setLoading(false);
  }, [orderId]);

  useEffect(() => {
    loadOrder();
  }, [loadOrder]);

  async function updateStatus(newStatus: string) {
    if (!order) return;

    setUpdating(true);
    setError("");

    const { error } = await supabase
      .from("orders")
      .update({ status: newStatus })
      .eq("id", order.id);

    if (error) {
      console.error("Order status update failed:", error);
      setError(`Status update failed: ${error.message}`);
    } else {
      setOrder({ ...order, status: newStatus });
    }

    setUpdating(false);
  }

  function downloadPDF() {
    if (!order) return;

    const pdf = new jsPDF();
    const pageWidth = pdf.internal.pageSize.getWidth();
    const margin = 18;
    const usableWidth = pageWidth - margin * 2;
    let y = 20;

    const addLine = (value: string, size = 10) => {
      pdf.setFontSize(size);
      const lines = pdf.splitTextToSize(value, usableWidth);
      const height = lines.length * (size * 0.45) + 3;

      if (y + height > 275) {
        pdf.addPage();
        y = 20;
      }

      pdf.text(lines, margin, y);
      y += height;
    };

    pdf.setFont("helvetica", "bold");
    addLine("Dealstack", 22);

    pdf.setFont("helvetica", "normal");
    addLine("ORDER DETAILS", 15);
    addLine(`Order ID: ${orderNumber(order.id)}`);
    addLine(
      `Order Date: ${
        order.created_at
          ? new Date(order.created_at).toLocaleString("en-IN")
          : "Unavailable"
      }`
    );
    addLine(`Order Status: ${order.status || "Pending"}`);
    y += 4;

    pdf.setFont("helvetica", "bold");
    addLine("Customer Details", 13);
    pdf.setFont("helvetica", "normal");
    addLine(`Name: ${order.customer_name || "-"}`);
    addLine(`Email: ${order.customer_email || "-"}`);
    addLine(`Phone: ${order.customer_phone || "-"}`);
    addLine(`Shipping Address: ${order.address || "-"}`);
    y += 4;

    pdf.setFont("helvetica", "bold");
    addLine("Products Ordered", 13);
    pdf.setFont("helvetica", "normal");

    for (const product of order.products || []) {
      const title = product.title || product.name || "Product";
      const quantity = Number(product.quantity || 0);
      const price = Number(product.price || 0);

      addLine(title);
      addLine(
        `Quantity: ${quantity} x Rs. ${price.toLocaleString("en-IN")} = Rs. ${(quantity * price).toLocaleString("en-IN")}`
      );
      y += 2;
    }

    y += 4;
    pdf.setFont("helvetica", "bold");
    addLine(`Order Total: Rs. ${Number(order.total_price || 0).toLocaleString("en-IN")}`, 14);

    pdf.setFont("helvetica", "normal");
    y += 4;
    addLine("This document is an order summary, not a GST tax invoice.", 9);

    pdf.save(`Dealstack-Order-${order.id}.pdf`);
  }

  if (loading) {
    return (
      <ProtectedRoute>
        <main className="min-h-screen bg-black p-8 text-white">
          Loading order details...
        </main>
      </ProtectedRoute>
    );
  }

  if (!order) {
    return (
      <ProtectedRoute>
        <main className="min-h-screen bg-black px-4 py-10 text-white">
          <div className="mx-auto max-w-3xl rounded-2xl border border-gray-800 bg-gray-900 p-8">
            <h1 className="text-2xl font-bold">Order unavailable</h1>
            <p className="mt-3 text-gray-400">{error || "Order not found."}</p>
            <Link
              href="/admin/orders"
              className="mt-6 inline-block rounded-lg bg-yellow-400 px-5 py-3 font-bold text-black"
            >
              Back to Orders
            </Link>
          </div>
        </main>
      </ProtectedRoute>
    );
  }

  const products = order.products || [];
  const itemCount = products.reduce(
    (sum, product) => sum + Number(product.quantity || 0),
    0
  );

  const subtotal = products.reduce(
    (sum, product) =>
      sum + Number(product.price || 0) * Number(product.quantity || 0),
    0
  );

  return (
    <ProtectedRoute>
      <main className="min-h-screen bg-black px-4 py-6 text-white sm:px-8">
        <div className="mx-auto max-w-6xl">
          <Link
            href="/admin/orders"
            className="inline-flex rounded-lg border border-gray-700 bg-gray-900 px-4 py-2 text-sm font-semibold hover:border-yellow-400 hover:text-yellow-400"
          >
            ← Back to Orders
          </Link>

          <div className="mt-8 flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
            <div>
              <p className="text-sm font-semibold uppercase tracking-wider text-gray-500">
                Order Management
              </p>
              <h1 className="mt-2 text-3xl font-extrabold sm:text-4xl">
                #{orderNumber(order.id)}
              </h1>
              <p className="mt-2 text-sm text-gray-400">
                {order.created_at
                  ? new Date(order.created_at).toLocaleString("en-IN")
                  : "Date unavailable"}
              </p>
            </div>

            <button
              onClick={downloadPDF}
              className="rounded-lg bg-yellow-400 px-5 py-3 font-bold text-black hover:bg-yellow-300"
            >
              Download Order PDF
            </button>
          </div>

          {error && (
            <div className="mt-5 rounded-xl border border-red-900 bg-red-950/50 p-4 text-sm text-red-300">
              {error}
            </div>
          )}

          <div className="mt-8 grid gap-5 lg:grid-cols-[1fr_320px]">
            <div className="space-y-5">
              <section className="rounded-2xl border border-gray-800 bg-gray-900 p-5 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="text-xl font-bold">Products Ordered</h2>
                  <span className="rounded-full border border-gray-700 px-3 py-1 text-xs text-gray-300">
                    {itemCount} items
                  </span>
                </div>

                {products.length === 0 ? (
                  <p className="mt-5 text-sm text-gray-400">
                    No product details are available for this order.
                  </p>
                ) : (
                  <div className="mt-5 space-y-4">
                    {products.map((product, index) => {
                      const quantity = Number(product.quantity || 0);
                      const price = Number(product.price || 0);

                      return (
                        <div
                          key={`${product.id ?? product.slug ?? "product"}-${index}`}
                          className="flex flex-col gap-4 rounded-xl border border-gray-800 bg-black/40 p-4 sm:flex-row sm:items-center"
                        >
                          <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-lg border border-gray-800 bg-gray-800">
                            {product.image ? (
                              <Image
                                src={product.image}
                                alt={product.title || "Order product"}
                                fill
                                sizes="96px"
                                className="object-contain p-2"
                              />
                            ) : (
                              <div className="flex h-full items-center justify-center text-xs text-gray-500">
                                No image
                              </div>
                            )}
                          </div>

                          <div className="min-w-0 flex-1">
                            <h3 className="font-bold">
                              {product.title || product.name || "Product"}
                            </h3>
                            {product.category && (
                              <p className="mt-1 text-xs text-gray-500">
                                {product.category}
                              </p>
                            )}
                            {product.slug && (
                              <p className="mt-1 break-all text-xs text-gray-600">
                                {product.slug}
                              </p>
                            )}
                            <p className="mt-3 text-sm text-gray-300">
                              {money(price)} × {quantity}
                            </p>
                          </div>

                          <div className="sm:text-right">
                            <p className="text-xs text-gray-500">Item Total</p>
                            <p className="mt-1 text-lg font-bold text-yellow-400">
                              {money(price * quantity)}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                <div className="mt-6 space-y-3 border-t border-gray-800 pt-5">
                  <div className="flex justify-between text-sm text-gray-400">
                    <span>Items subtotal</span>
                    <span>{money(subtotal)}</span>
                  </div>
                  <div className="flex justify-between border-t border-gray-800 pt-4">
                    <span className="text-lg font-bold">Order Total</span>
                    <span className="text-2xl font-extrabold text-yellow-400">
                      {money(order.total_price)}
                    </span>
                  </div>
                </div>
              </section>

              <section className="rounded-2xl border border-gray-800 bg-gray-900 p-5 sm:p-6">
                <h2 className="text-xl font-bold">Customer Information</h2>
                <div className="mt-5 grid gap-5 sm:grid-cols-2">
                  <div>
                    <p className="text-xs uppercase tracking-wide text-gray-500">Customer Name</p>
                    <p className="mt-2 font-semibold">{order.customer_name || "—"}</p>
                  </div>
                  <div>
                    <p className="text-xs uppercase tracking-wide text-gray-500">Phone Number</p>
                    <p className="mt-2 font-semibold">{order.customer_phone || "—"}</p>
                  </div>
                  <div className="sm:col-span-2">
                    <p className="text-xs uppercase tracking-wide text-gray-500">Email Address</p>
                    <p className="mt-2 break-all font-semibold">{order.customer_email || "—"}</p>
                  </div>
                  <div className="sm:col-span-2">
                    <p className="text-xs uppercase tracking-wide text-gray-500">Shipping Address</p>
                    <p className="mt-2 whitespace-pre-line leading-7 text-gray-300">
                      {order.address || "No shipping address provided."}
                    </p>
                  </div>
                </div>

                {order.customer_phone && (
                  <a
                    href={`tel:${order.customer_phone}`}
                    className="mt-5 inline-flex rounded-lg border border-gray-700 px-4 py-2 text-sm font-semibold hover:border-yellow-400 hover:text-yellow-400"
                  >
                    Call Customer
                  </a>
                )}
              </section>
            </div>

            <aside className="space-y-5">
              <section className="rounded-2xl border border-gray-800 bg-gray-900 p-5">
                <h2 className="text-lg font-bold">Order Status</h2>

                <span className={`mt-4 inline-block rounded-full border px-4 py-2 text-sm font-semibold ${statusStyle(order.status || "Pending")}`}>
                  {order.status || "Pending"}
                </span>

                <label className="mb-2 mt-6 block text-xs font-semibold uppercase tracking-wide text-gray-500">
                  Change Status
                </label>
                <select
                  value={order.status || "Pending"}
                  disabled={updating}
                  onChange={(e) => updateStatus(e.target.value)}
                  className="w-full rounded-lg border border-gray-700 bg-black px-3 py-3 text-sm text-white outline-none focus:border-yellow-400 disabled:opacity-50"
                >
                  {STATUSES.map((status) => (
                    <option key={status} value={status}>{status}</option>
                  ))}
                </select>

                {updating && (
                  <p className="mt-2 text-xs text-yellow-400">Updating status...</p>
                )}
              </section>

              <section className="rounded-2xl border border-gray-800 bg-gray-900 p-5">
                <h2 className="text-lg font-bold">Order Summary</h2>
                <div className="mt-5 space-y-4 text-sm">
                  <div className="flex justify-between gap-3">
                    <span className="text-gray-400">Order ID</span>
                    <span className="font-semibold">{orderNumber(order.id)}</span>
                  </div>
                  <div className="flex justify-between gap-3">
                    <span className="text-gray-400">Products</span>
                    <span className="font-semibold">{itemCount} items</span>
                  </div>
                  <div className="flex justify-between gap-3">
                    <span className="text-gray-400">Order Date</span>
                    <span className="text-right font-semibold">
                      {order.created_at
                        ? new Date(order.created_at).toLocaleDateString("en-IN")
                        : "—"}
                    </span>
                  </div>
                  <div className="flex justify-between gap-3 border-t border-gray-800 pt-4">
                    <span className="font-bold">Total</span>
                    <span className="text-lg font-extrabold text-yellow-400">
                      {money(order.total_price)}
                    </span>
                  </div>
                </div>
              </section>
            </aside>
          </div>
        </div>
      </main>
    </ProtectedRoute>
  );
}
