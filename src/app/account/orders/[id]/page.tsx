"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { jsPDF } from "jspdf";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { supabase } from "@/lib/supabase";
import toast from "react-hot-toast";

type OrderProduct = {
  id?: number | string;
  title?: string;
  name?: string;
  price?: number | string;
  quantity?: number;
};

type Order = {
  id: number;
  user_id: string;
  customer_name: string;
  customer_email: string | null;
  customer_phone: string | null;
  address: string;
  products: OrderProduct[] | null;
  total_price: number | string;
  status: string | null;
  created_at: string | null;
};

function formatPrice(value: number | string | null | undefined) {
  return `₹${Number(value ?? 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function formatDate(value: string | null) {
  if (!value) return "Date unavailable";
  return new Date(value).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
}

function OrderDetailsContent() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const searchParams = useSearchParams();
  const orderId = params.id;
  const shouldDownload = searchParams.get("download") === "1";
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [downloading, setDownloading] = useState(false);
  const autoDownloadStarted = useRef(false);

  useEffect(() => {
    let active = true;
    async function loadOrder() {
      if (!orderId || !/^\d+$/.test(orderId)) {
        setErrorMessage("The order number is invalid.");
        setLoading(false);
        return;
      }
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (!active) return;
      if (authError || !user) {
        router.replace("/customer-login");
        return;
      }
      const { data, error } = await supabase
        .from("orders")
        .select("id, user_id, customer_name, customer_email, customer_phone, address, products, total_price, status, created_at")
        .eq("id", orderId)
        .eq("user_id", user.id)
        .single();
      if (!active) return;
      if (error || !data) {
        console.error("Loading order details failed:", error);
        setErrorMessage("We couldn't find this order in your account.");
      } else {
        setOrder(data as Order);
      }
      setLoading(false);
    }
    void loadOrder();
    return () => { active = false; };
  }, [orderId, router]);

  const downloadPDF = useCallback(() => {
    if (!order || downloading) return;
    setDownloading(true);
    try {
      const pdf = new jsPDF();
      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      const margin = 16;
      const contentWidth = pageWidth - margin * 2;
      let y = 20;
      const addWrapped = (text: string, x = margin, width = contentWidth) => {
        const lines = pdf.splitTextToSize(text, width);
        pdf.text(lines, x, y);
        y += lines.length * 6;
      };
      const ensureSpace = (height: number) => {
        if (y + height > pageHeight - 18) { pdf.addPage(); y = 20; }
      };

      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(22);
      pdf.text("Dealstack", margin, y);
      y += 10;
      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(15);
      pdf.text("ORDER CONFIRMATION", margin, y);
      y += 8;
      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(9);
      pdf.text("Order confirmation only — not a GST tax invoice or proof of payment.", margin, y);
      y += 9;
      pdf.setDrawColor(190);
      pdf.line(margin, y, pageWidth - margin, y);
      y += 9;
      pdf.setFontSize(10);
      addWrapped(`Order number: #DS${String(order.id).padStart(4, "0")}`);
      addWrapped(`Order date: ${formatDate(order.created_at)}`);
      addWrapped(`Order status: ${order.status || "Pending"}`);
      y += 3;
      pdf.setFont("helvetica", "bold");
      pdf.text("CUSTOMER DETAILS", margin, y);
      y += 7;
      pdf.setFont("helvetica", "normal");
      addWrapped(`Name: ${order.customer_name || "Not provided"}`);
      addWrapped(`Email: ${order.customer_email || "Not provided"}`);
      addWrapped(`Phone: ${order.customer_phone || "Not provided"}`);
      addWrapped(`Delivery address: ${order.address || "Not provided"}`);
      y += 3;
      pdf.setFont("helvetica", "bold");
      pdf.text("ORDER ITEMS", margin, y);
      y += 7;
      pdf.setFontSize(9);
      pdf.text("Product", margin, y);
      pdf.text("Qty", pageWidth - margin - 65, y);
      pdf.text("Unit price", pageWidth - margin - 43, y);
      pdf.text("Amount", pageWidth - margin, y, { align: "right" });
      y += 3;
      pdf.line(margin, y, pageWidth - margin, y);
      y += 6;
      pdf.setFont("helvetica", "normal");
      for (const product of Array.isArray(order.products) ? order.products : []) {
        const title = product.title || product.name || "Product";
        const qty = Number(product.quantity ?? 0);
        const unit = Number(product.price ?? 0);
        const lines = pdf.splitTextToSize(title, 76);
        const rowHeight = Math.max(8, lines.length * 5 + 3);
        ensureSpace(rowHeight + 4);
        pdf.text(lines, margin, y);
        pdf.text(String(qty), pageWidth - margin - 65, y);
        pdf.text(formatPrice(unit), pageWidth - margin - 43, y);
        pdf.text(formatPrice(unit * qty), pageWidth - margin, y, { align: "right" });
        y += rowHeight;
      }
      ensureSpace(25);
      y += 3;
      pdf.line(margin, y, pageWidth - margin, y);
      y += 9;
      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(12);
      pdf.text("Order total", margin, y);
      pdf.text(formatPrice(order.total_price), pageWidth - margin, y, { align: "right" });
      y += 12;
      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(9);
      addWrapped("This document confirms that an order was recorded by Dealstack. It is not a GST tax invoice or proof of payment.");
      const pages = pdf.getNumberOfPages();
      for (let page = 1; page <= pages; page++) {
        pdf.setPage(page);
        pdf.setFontSize(8);
        pdf.setTextColor(110);
        pdf.text(`Order ${order.id} | Page ${page} of ${pages}`, pageWidth / 2, pageHeight - 8, { align: "center" });
      }
      pdf.save(`Dealstack-Order-${order.id}.pdf`);
    } catch (error) {
      console.error("PDF generation failed:", error);
      toast.error("Could not generate the order PDF.");
    } finally {
      setDownloading(false);
    }
  }, [order, downloading]);

  useEffect(() => {
    if (order && shouldDownload && !autoDownloadStarted.current) {
      autoDownloadStarted.current = true;
      downloadPDF();
    }
  }, [order, shouldDownload, downloadPDF]);

  const products = Array.isArray(order?.products) ? order.products : [];

  if (loading) {
    return <><Navbar /><main className="flex min-h-[60vh] items-center justify-center bg-white px-5 text-slate-600">Loading order details...</main><Footer /></>;
  }

  if (!order) {
    return <><Navbar /><main className="flex min-h-[60vh] flex-col items-center justify-center bg-white px-5 text-center"><h1 className="text-2xl font-black text-[#101827]">Order not found</h1><p className="mt-3 max-w-md text-sm text-slate-600">{errorMessage || "This order could not be loaded."}</p><Link href="/account" className="mt-6 rounded-xl bg-yellow-400 px-5 py-3 text-sm font-bold text-black hover:bg-yellow-300">Back to My Account</Link></main><Footer /></>;
  }

  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-white text-slate-900">
        <section className="bg-[#101827] text-white">
          <div className="mx-auto max-w-6xl px-5 py-7 sm:px-8 sm:py-9">
            <Link href="/account" className="text-sm font-medium text-slate-300 transition hover:text-yellow-400">← Back to My Account</Link>
            <p className="mt-5 text-xs font-bold uppercase tracking-[0.18em] text-yellow-400">Dealstack customer portal</p>
            <div className="mt-2 flex flex-wrap items-end justify-between gap-4">
              <div><h1 className="text-3xl font-black sm:text-4xl">Order Details</h1><p className="mt-2 text-sm text-slate-300">Order #DS{String(order.id).padStart(4, "0")} · {formatDate(order.created_at)}</p></div>
              <span className="rounded-full border border-white/20 bg-white/10 px-4 py-2 text-sm font-semibold">{order.status || "Pending"}</span>
            </div>
          </div>
        </section>

        <div className="mx-auto grid max-w-6xl grid-cols-1 gap-6 px-5 py-8 sm:px-8 lg:grid-cols-[1fr_320px]">
          <section className="space-y-6">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <h2 className="text-lg font-black text-[#101827]">Items in this order</h2>
              <div className="mt-4 divide-y divide-slate-100">
                {products.length ? products.map((product, index) => {
                  const qty = Number(product.quantity ?? 0);
                  const price = Number(product.price ?? 0);
                  return <div key={`${product.id ?? product.title ?? index}-${index}`} className="flex items-start justify-between gap-4 py-4 first:pt-0 last:pb-0"><div className="min-w-0"><p className="font-semibold text-slate-900">{product.title || product.name || "Product"}</p><p className="mt-1 text-sm text-slate-500">Quantity: {qty} · {formatPrice(price)} each</p></div><p className="shrink-0 font-bold text-[#101827]">{formatPrice(price * qty)}</p></div>;
                }) : <p className="py-4 text-sm text-slate-500">No item details are available for this order.</p>}
              </div>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <h2 className="text-lg font-black text-[#101827]">Delivery details</h2>
              <p className="mt-4 font-semibold text-slate-900">{order.customer_name}</p>
              {order.customer_email && <p className="mt-1 text-sm text-slate-600">{order.customer_email}</p>}
              {order.customer_phone && <p className="mt-1 text-sm text-slate-600">{order.customer_phone}</p>}
              <p className="mt-3 whitespace-pre-line text-sm leading-6 text-slate-600">{order.address || "No delivery address recorded."}</p>
            </div>
          </section>

          <aside className="h-fit rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:sticky lg:top-24 sm:p-6">
            <h2 className="text-lg font-black text-[#101827]">Order Summary</h2>
            <div className="mt-5 flex justify-between gap-3 text-sm"><span className="text-slate-500">Order number</span><span className="font-semibold">#DS{String(order.id).padStart(4, "0")}</span></div>
            <div className="mt-3 flex justify-between gap-3 text-sm"><span className="text-slate-500">Status</span><span className="font-semibold">{order.status || "Pending"}</span></div>
            <div className="mt-3 flex justify-between gap-3 text-sm"><span className="text-slate-500">Items</span><span className="font-semibold">{products.reduce((sum, item) => sum + Number(item.quantity ?? 0), 0)}</span></div>
            <div className="mt-5 border-t border-slate-200 pt-5"><div className="flex items-center justify-between gap-3"><span className="font-bold text-[#101827]">Order Total</span><span className="text-xl font-black text-[#101827]">{formatPrice(order.total_price)}</span></div></div>
            <button type="button" onClick={downloadPDF} disabled={downloading} className="mt-6 w-full rounded-xl bg-yellow-400 px-4 py-3 font-bold text-black transition hover:bg-yellow-300 disabled:opacity-50">{downloading ? "Preparing PDF..." : "Download Order PDF"}</button>
            <p className="mt-3 text-xs leading-5 text-slate-500">This order confirmation is not a GST tax invoice or proof of payment.</p>
            <Link href="/account" className="mt-4 block text-center text-sm font-semibold text-[#101827] underline underline-offset-4 hover:text-slate-600">Return to My Account</Link>
          </aside>
        </div>
      </main>
      <Footer />
    </>
  );
}

export default function OrderDetailsPage() {
  return <Suspense fallback={<><Navbar /><main className="flex min-h-[60vh] items-center justify-center bg-white text-slate-600">Loading order details...</main><Footer /></>}><OrderDetailsContent /></Suspense>;
}
