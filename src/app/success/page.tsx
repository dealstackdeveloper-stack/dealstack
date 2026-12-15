"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { jsPDF } from "jspdf";
import { supabase } from "@/lib/supabase";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

const BUSINESS_DETAILS = {
  name: "Dealstack",
  gstin: "[ADD GSTIN HERE]",
  address: "[ADD REGISTERED BUSINESS ADDRESS HERE]",
};

type OrderProduct = {
  title?: string;
  name?: string;
  price: number | string;
  quantity: number;
};

type Order = {
  id: number;
  user_id: string;
  customer_name: string;
  customer_email: string | null;
  customer_phone: string | null;
  address: string;
  products: OrderProduct[];
  total_price: number;
  status: string;
  created_at: string;
};

function formatINR(value: number) {
  return `₹${Number(value).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function SuccessPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const orderId = searchParams.get("orderId");

  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [generatingPDF, setGeneratingPDF] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadOrder() {
      if (!orderId || !/^\d+$/.test(orderId)) {
        setErrorMessage("The order number is missing or invalid.");
        setLoading(false);
        return;
      }

      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (!active) return;

      if (authError || !user) {
        router.replace("/customer-login");
        return;
      }

      const { data, error } = await supabase
        .from("orders")
        .select(
          "id, user_id, customer_name, customer_email, customer_phone, address, products, total_price, status, created_at"
        )
        .eq("id", orderId)
        .eq("user_id", user.id)
        .single();

      if (!active) return;

      if (error || !data) {
        console.error("Loading order failed:", error);
        setErrorMessage(
          "We could not find this order in your account. Please check My Account or contact support."
        );
        setLoading(false);
        return;
      }

      setOrder(data as Order);
      setLoading(false);
    }

    void loadOrder();

    return () => {
      active = false;
    };
  }, [orderId, router]);

  async function downloadPDF() {
    if (!order || generatingPDF) return;

    setGeneratingPDF(true);

    try {
      const pdf = new jsPDF();
      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      const margin = 16;
      const contentWidth = pageWidth - margin * 2;
      let y = 20;

      function addText(
        value: string,
        x: number,
        yPosition: number,
        maxWidth = contentWidth
      ) {
        const lines = pdf.splitTextToSize(value, maxWidth);
        pdf.text(lines, x, yPosition);
        return lines.length * 6;
      }

      function ensureSpace(requiredHeight: number) {
        if (y + requiredHeight > pageHeight - 20) {
          pdf.addPage();
          y = 20;
        }
      }

      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(22);
      pdf.text(BUSINESS_DETAILS.name, margin, y);
      y += 9;

      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(10);
      y += addText(`Business address: ${BUSINESS_DETAILS.address}`, margin, y);
      y += addText(`GSTIN: ${BUSINESS_DETAILS.gstin}`, margin, y);
      y += 5;

      pdf.setDrawColor(190);
      pdf.line(margin, y, pageWidth - margin, y);
      y += 9;

      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(16);
      pdf.text("ORDER CONFIRMATION", margin, y);
      y += 8;

      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(10);
      pdf.text("NOT A GST TAX INVOICE", margin, y);
      y += 8;

      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(10);
      y += addText(`Order number: ${order.id}`, margin, y);
      y += addText(
        `Order date: ${new Date(order.created_at).toLocaleString("en-IN")}`,
        margin,
        y
      );
      y += addText(`Order status: ${order.status}`, margin, y);
      y += 7;

      pdf.setFont("helvetica", "bold");
      pdf.text("CUSTOMER DETAILS", margin, y);
      y += 7;

      pdf.setFont("helvetica", "normal");
      y += addText(`Name: ${order.customer_name}`, margin, y);
      y += addText(`Email: ${order.customer_email || "Not provided"}`, margin, y);
      y += addText(`Phone: ${order.customer_phone || "Not provided"}`, margin, y);
      y += addText(`Delivery address: ${order.address}`, margin, y);
      y += 7;

      pdf.setFont("helvetica", "bold");
      pdf.text("ORDER ITEMS", margin, y);
      y += 7;

      pdf.setFontSize(9);
      pdf.text("Product", margin, y);
      pdf.text("Qty", pageWidth - margin - 65, y);
      pdf.text("Unit price", pageWidth - margin - 45, y);
      pdf.text("Amount", pageWidth - margin, y, { align: "right" });
      y += 3;
      pdf.line(margin, y, pageWidth - margin, y);
      y += 6;

      pdf.setFont("helvetica", "normal");
      const products = Array.isArray(order.products) ? order.products : [];

      for (const product of products) {
        const title = product.title || product.name || "Product";
        const quantity = Number(product.quantity) || 0;
        const unitPrice = Number(product.price) || 0;
        const amount = quantity * unitPrice;
        const titleLines = pdf.splitTextToSize(title, 78);
        const rowHeight = Math.max(8, titleLines.length * 5 + 3);

        ensureSpace(rowHeight + 5);
        pdf.text(titleLines, margin, y);
        pdf.text(String(quantity), pageWidth - margin - 65, y);
        pdf.text(formatINR(unitPrice), pageWidth - margin - 45, y);
        pdf.text(formatINR(amount), pageWidth - margin, y, { align: "right" });
        y += rowHeight;
      }

      y += 3;
      ensureSpace(35);
      pdf.line(margin, y, pageWidth - margin, y);
      y += 9;

      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(12);
      pdf.text("Order total:", margin, y);
      pdf.text(formatINR(Number(order.total_price)), pageWidth - margin, y, {
        align: "right",
      });

      y += 12;
      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(9);
      y += addText(
        "This document confirms that an order was recorded by Dealstack. It is not a GST tax invoice or proof of payment.",
        margin,
        y
      );
      y += 4;
      addText(
        "GST treatment, applicable taxes, and the final tax invoice must be confirmed separately by Dealstack.",
        margin,
        y
      );

      const pageCount = pdf.getNumberOfPages();
      for (let page = 1; page <= pageCount; page++) {
        pdf.setPage(page);
        pdf.setFontSize(8);
        pdf.setTextColor(100);
        pdf.text(
          `Order ${order.id} | Page ${page} of ${pageCount}`,
          pageWidth / 2,
          pageHeight - 8,
          { align: "center" }
        );
      }

      pdf.save(`Dealstack-Order-${order.id}.pdf`);
    } catch (error) {
      console.error("PDF generation failed:", error);
      window.alert("Could not generate the PDF. Please try again.");
    } finally {
      setGeneratingPDF(false);
    }
  }

  if (loading) {
    return (
      <>
        <Navbar />
        <main className="flex min-h-[60vh] items-center justify-center bg-white px-6 text-slate-700">
          <div className="text-center">
            <div className="mx-auto h-9 w-9 animate-spin rounded-full border-2 border-slate-200 border-t-[#101827]" />
            <p className="mt-4 text-sm">Loading your order...</p>
          </div>
        </main>
        <Footer />
      </>
    );
  }

  if (!order) {
    return (
      <>
        <Navbar />
        <main className="flex min-h-[60vh] items-center justify-center bg-white px-5 py-12 text-center">
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-7 shadow-sm sm:p-9">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-red-50 text-2xl text-red-600">
              !
            </div>
            <h1 className="mt-5 text-2xl font-black text-[#101827]">Order Confirmation</h1>
            <p className="mt-3 text-sm leading-6 text-slate-600">
              {errorMessage || "The order could not be loaded."}
            </p>
            <Link
              href="/account"
              className="mt-7 inline-flex rounded-lg bg-[#101827] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#1c293d]"
            >
              Go to My Account
            </Link>
          </div>
        </main>
        <Footer />
      </>
    );
  }

  const orderDate = new Date(order.created_at).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });

  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-white text-slate-900">
        <section className="bg-[#101827] text-white">
          <div className="mx-auto max-w-6xl px-5 py-7 sm:px-8 sm:py-9">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-yellow-400">
              Dealstack Store
            </p>
            <h1 className="mt-2 text-2xl font-black tracking-tight sm:text-3xl">
              Order Confirmation
            </h1>
            <p className="mt-2 text-sm text-slate-300">
              Your order details are shown below.
            </p>
          </div>
        </section>

        <div className="mx-auto max-w-5xl px-5 py-8 sm:px-8 sm:py-12">
          <section className="mx-auto max-w-3xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="px-5 py-8 text-center sm:px-10 sm:py-10">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border-2 border-emerald-500 bg-emerald-50 text-3xl font-semibold text-emerald-600">
                ✓
              </div>
              <p className="mt-5 text-xs font-bold uppercase tracking-[0.18em] text-emerald-700">
                Order received
              </p>
              <h2 className="mt-2 text-3xl font-black tracking-tight text-[#101827] sm:text-4xl">
                Thank you for your order!
              </h2>
              <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-slate-600 sm:text-base">
                Your order has been successfully recorded. You can review its details below or download the order confirmation.
              </p>
            </div>

            <div className="mx-5 rounded-xl border border-slate-200 bg-slate-50 p-5 sm:mx-8 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-4">
                <div>
                  <p className="text-xs text-slate-500">Order number</p>
                  <p className="mt-1 text-lg font-black text-[#101827]">#{order.id}</p>
                </div>
                <span className="inline-flex rounded-full bg-amber-100 px-3 py-1.5 text-xs font-bold text-amber-800">
                  {order.status}
                </span>
              </div>

              <dl className="mt-4 space-y-4">
                <div className="flex justify-between gap-4 text-sm">
                  <dt className="text-slate-500">Order date</dt>
                  <dd className="text-right font-semibold text-slate-800">{orderDate}</dd>
                </div>
                <div className="flex justify-between gap-4 text-sm">
                  <dt className="text-slate-500">Customer</dt>
                  <dd className="text-right font-semibold text-slate-800">{order.customer_name}</dd>
                </div>
                <div className="flex justify-between gap-4 text-sm">
                  <dt className="text-slate-500">Items</dt>
                  <dd className="text-right font-semibold text-slate-800">
                    {Array.isArray(order.products)
                      ? order.products.reduce((sum, product) => sum + (Number(product.quantity) || 0), 0)
                      : 0}
                  </dd>
                </div>
                <div className="flex justify-between gap-4 border-t border-slate-200 pt-4">
                  <dt className="font-bold text-slate-800">Order total</dt>
                  <dd className="text-xl font-black text-[#101827]">{formatINR(Number(order.total_price))}</dd>
                </div>
              </dl>
            </div>

            <div className="px-5 pb-7 pt-5 sm:px-8 sm:pb-9">
              

              <button
                type="button"
                onClick={downloadPDF}
                disabled={generatingPDF}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-yellow-400 px-5 py-3.5 text-sm font-extrabold text-black transition hover:bg-yellow-300 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {generatingPDF ? "Generating PDF..." : "Download Order Confirmation PDF"}
              </button>

              <button
                type="button"
                onClick={() => window.print()}
                className="mt-3 w-full rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                Print This Page
              </button>

              <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Link
                  href="/products"
                  className="rounded-xl bg-[#101827] px-5 py-3 text-center text-sm font-bold text-white transition hover:bg-[#1c293d]"
                >
                  Continue Shopping
                </Link>
                <Link
                  href="/account"
                  className="rounded-xl border border-slate-300 px-5 py-3 text-center text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                >
                  View My Account
                </Link>
              </div>
            </div>
          </section>
        </div>
      </main>
      <Footer />
    </>
  );
}

export default function SuccessPage() {
  return (
    <Suspense
      fallback={
        <>
          <Navbar />
          <main className="flex min-h-[60vh] items-center justify-center bg-white px-6 text-slate-700">
            <p className="text-sm">Loading order confirmation...</p>
          </main>
          <Footer />
        </>
      }
    >
      <SuccessPageContent />
    </Suspense>
  );
}
