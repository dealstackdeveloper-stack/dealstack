
"use client";

import { useCallback, useEffect, useState } from "react";
import type { FormEvent } from "react";
import ProtectedRoute from "@/components/ProtectedRoute";
import { supabase } from "@/lib/supabase";
import toast from "react-hot-toast";

type Partner = {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  status: "active" | "inactive";
  notes?: string | null;
  created_at: string;
};

type ReferralCode = {
  id: string;
  partner_id: string;
  code: string;
  discount_percent: number;
  commission_percent: number;
  max_uses: number | null;
  uses_count: number;
  valid_from: string | null;
  valid_until: string | null;
  status: "active" | "inactive";
};

type Commission = {
  id: string;
  partner_id: string;
  referral_code_id: string | null;
  order_id: string;
  order_amount: number;
  commission_percent: number;
  commission_amount: number;
  status: "pending" | "approved" | "paid" | "cancelled";
  created_at: string;
};

const money = (n: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(n || 0));

function getErrorMessage(err: unknown): string {
  if (!err) return "Unknown error.";

  if (typeof err === "string") return err;

  if (typeof err === "object") {
    const e = err as Record<string, unknown>;

    const parts = [
      e.message,
      e.details,
      e.hint,
      e.code ? `Code: ${e.code}` : null,
    ].filter(Boolean);

    if (parts.length) return parts.join(" | ");

    try {
      return JSON.stringify(err);
    } catch {
      return "Unknown error.";
    }
  }

  return String(err);
}

export default function AdminReferralsPage() {
  const [partners, setPartners] = useState<Partner[]>([]);
  const [codes, setCodes] = useState<ReferralCode[]>([]);
  const [commissions, setCommissions] = useState<Commission[]>([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showForm, setShowForm] = useState(false);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [discount, setDiscount] = useState("0");
  const [commission, setCommission] = useState("5");
  const [validUntil, setValidUntil] = useState("");

  const load = useCallback(async () => {
    setLoading(true);

    try {
      const [p, c, a] = await Promise.all([
        supabase
          .from("referral_partners")
          .select("*")
          .order("created_at", { ascending: false }),

        supabase
          .from("referral_codes")
          .select("*")
          .order("created_at", { ascending: false }),

        supabase
          .from("affiliate_commissions")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(100),
      ]);

      const error = p.error || c.error || a.error;

      if (error) {
        console.error("Affiliate data loading error:", error);
        toast.error(`Unable to load affiliate data: ${getErrorMessage(error)}`);
      }

      setPartners((p.data || []) as Partner[]);
      setCodes((c.data || []) as ReferralCode[]);
      setCommissions((a.data || []) as Commission[]);
    } catch (err) {
      console.error("Affiliate load exception:", err);
      toast.error(`Unable to load affiliate data: ${getErrorMessage(err)}`);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function addAffiliate(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const cleanName = name.trim();
    const normalizedCode = code.trim().toUpperCase().replace(/\s+/g, "");
    const discountValue = Number(discount);
    const commissionValue = Number(commission);

    if (!cleanName || !normalizedCode) {
      toast.error("Name and affiliate code are required.");
      return;
    }

    if (
      !Number.isFinite(discountValue) ||
      discountValue < 0 ||
      discountValue > 100
    ) {
      toast.error("Discount must be between 0 and 100.");
      return;
    }

    if (
      !Number.isFinite(commissionValue) ||
      commissionValue < 0 ||
      commissionValue > 100
    ) {
      toast.error("Commission must be between 0 and 100.");
      return;
    }

    setSaving(true);

    let createdPartnerId: string | null = null;

    try {
      // Step 1: Check whether the affiliate code already exists.
      const { data: existingCode, error: checkError } = await supabase
        .from("referral_codes")
        .select("id")
        .eq("code", normalizedCode)
        .maybeSingle();

      if (checkError) {
        console.error("Affiliate code check failed:", checkError);
        throw new Error(
          `Code check failed: ${getErrorMessage(checkError)}`
        );
      }

      if (existingCode) {
        toast.error("This affiliate code already exists. Please use another code.");
        setSaving(false);
        return;
      }

      // Step 2: Create the creator.
      const { data: partner, error: partnerError } = await supabase
        .from("referral_partners")
        .insert({
          name: cleanName,
          email: email.trim() || null,
          phone: phone.trim() || null,
        })
        .select("id")
        .single();

      if (partnerError) {
        console.error("Creator insert failed:", partnerError);
        throw new Error(
          `Creator creation failed: ${getErrorMessage(partnerError)}`
        );
      }

      if (!partner?.id) {
        throw new Error("Supabase did not return the new creator ID.");
      }

      createdPartnerId = partner.id;

      // Step 3: Create the creator's affiliate code.
      const codePayload = {
        partner_id: partner.id,
        code: normalizedCode,
        discount_percent: discountValue,
        commission_percent: commissionValue,
        valid_until: validUntil
          ? new Date(`${validUntil}T23:59:59`).toISOString()
          : null,
      };

      const { error: codeError } = await supabase
        .from("referral_codes")
        .insert(codePayload);

      if (codeError) {
        console.error("Affiliate code insert failed:", codeError);

        // Attempt to clean up the creator if the code creation fails.
        const { error: cleanupError } = await supabase
          .from("referral_partners")
          .delete()
          .eq("id", partner.id);

        if (cleanupError) {
          console.error("Creator cleanup also failed:", cleanupError);

          throw new Error(
            `Code creation failed: ${getErrorMessage(codeError)}. ` +
            `The creator record may have been left in the database.`
          );
        }

        createdPartnerId = null;

        throw new Error(
          `Affiliate code creation failed: ${getErrorMessage(codeError)}`
        );
      }

      toast.success("Affiliate created successfully!");

      // Reset form.
      setName("");
      setEmail("");
      setPhone("");
      setCode("");
      setDiscount("0");
      setCommission("5");
      setValidUntil("");
      setShowForm(false);

      await load();
    } catch (err) {
      console.error("Affiliate creation process failed:", err);

      const message = getErrorMessage(err);
      toast.error(message, { duration: 10000 });
    } finally {
      setSaving(false);
    }
  }

  async function togglePartner(partner: Partner) {
    const next = partner.status === "active" ? "inactive" : "active";

    const { error } = await supabase
      .from("referral_partners")
      .update({ status: next })
      .eq("id", partner.id);

    if (error) {
      console.error("Affiliate status update failed:", error);
      toast.error(getErrorMessage(error));
      return;
    }

    toast.success(`Affiliate ${next === "active" ? "activated" : "deactivated"}.`);
    await load();
  }

  async function toggleCode(item: ReferralCode) {
    const next = item.status === "active" ? "inactive" : "active";

    const { error } = await supabase
      .from("referral_codes")
      .update({ status: next })
      .eq("id", item.id);

    if (error) {
      console.error("Affiliate code status update failed:", error);
      toast.error(getErrorMessage(error));
      return;
    }

    toast.success(`Code ${next === "active" ? "activated" : "deactivated"}.`);
    await load();
  }

  async function updateCommissionStatus(
    item: Commission,
    status: Commission["status"]
  ) {
    const update =
      status === "paid"
        ? { status, paid_at: new Date().toISOString() }
        : { status, paid_at: null };

    const { error } = await supabase
      .from("affiliate_commissions")
      .update(update)
      .eq("id", item.id);

    if (error) {
      console.error("Commission status update failed:", error);
      toast.error(getErrorMessage(error));
      return;
    }

    toast.success("Commission status updated.");
    await load();
  }

  const codeFor = (partnerId: string) =>
    codes.filter((c) => c.partner_id === partnerId);

  const totalSales = commissions
    .filter((c) => c.status !== "cancelled")
    .reduce((s, c) => s + Number(c.order_amount || 0), 0);

  const totalEarned = commissions
    .filter((c) => c.status !== "cancelled")
    .reduce((s, c) => s + Number(c.commission_amount || 0), 0);

  const pending = commissions
    .filter((c) => c.status === "pending" || c.status === "approved")
    .reduce((s, c) => s + Number(c.commission_amount || 0), 0);

  return (
    <ProtectedRoute>
      <main className="min-h-screen bg-black p-4 text-white sm:p-6 lg:p-10">
        <div className="mx-auto max-w-7xl">
          {/* Header */}
          <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-semibold uppercase tracking-wider text-yellow-400">
                Dealstack Admin
              </p>
              <h1 className="mt-2 text-3xl font-extrabold sm:text-4xl">
                Referrals & Affiliates
              </h1>
              <p className="mt-2 text-gray-400">
                Manage creators, promo codes and commission payouts.
              </p>
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => void load()}
                className="rounded-xl border border-gray-700 px-4 py-3 font-semibold hover:border-yellow-400"
              >
                ↻ Refresh
              </button>

              <button
                onClick={() => setShowForm((v) => !v)}
                className="rounded-xl bg-yellow-400 px-5 py-3 font-bold text-black hover:bg-yellow-300"
              >
                {showForm ? "Close Form" : "+ Add Affiliate"}
              </button>
            </div>
          </header>

          {/* Stats */}
          <section className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[
              { label: "Creators", value: partners.length },
              {
                label: "Active Creators",
                value: partners.filter((p) => p.status === "active").length,
              },
              { label: "Tracked Sales", value: money(totalSales) },
              { label: "Commission Outstanding", value: money(pending) },
            ].map((s) => (
              <div
                key={s.label}
                className="rounded-2xl border border-gray-800 bg-gray-900 p-5"
              >
                <p className="text-sm text-gray-400">{s.label}</p>
                <p className="mt-3 text-2xl font-extrabold">
                  {loading ? "…" : s.value}
                </p>
              </div>
            ))}
          </section>

          {/* Add Affiliate Form */}
          {showForm && (
            <form
              onSubmit={addAffiliate}
              className="mt-8 rounded-2xl border border-gray-800 bg-gray-900 p-5 sm:p-7"
            >
              <h2 className="text-xl font-bold">Add creator / affiliate</h2>

              <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <label className="text-sm text-gray-300">
                  Name *
                  <input
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="mt-2 w-full rounded-lg border border-gray-700 bg-gray-950 px-3 py-3 text-white"
                    placeholder="Creator name"
                  />
                </label>

                <label className="text-sm text-gray-300">
                  Email
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="mt-2 w-full rounded-lg border border-gray-700 bg-gray-950 px-3 py-3 text-white"
                    placeholder="email@example.com"
                  />
                </label>

                <label className="text-sm text-gray-300">
                  Phone
                  <input
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="mt-2 w-full rounded-lg border border-gray-700 bg-gray-950 px-3 py-3 text-white"
                    placeholder="Contact number"
                  />
                </label>

                <label className="text-sm text-gray-300">
                  Affiliate code *
                  <input
                    required
                    value={code}
                    onChange={(e) => setCode(e.target.value.toUpperCase())}
                    className="mt-2 w-full rounded-lg border border-gray-700 bg-gray-950 px-3 py-3 text-white"
                    placeholder="EVE10"
                  />
                </label>

                <label className="text-sm text-gray-300">
                  Customer discount (%)
                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="0.01"
                    value={discount}
                    onChange={(e) => setDiscount(e.target.value)}
                    className="mt-2 w-full rounded-lg border border-gray-700 bg-gray-950 px-3 py-3 text-white"
                  />
                </label>

                <label className="text-sm text-gray-300">
                  Creator commission (%)
                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="0.01"
                    value={commission}
                    onChange={(e) => setCommission(e.target.value)}
                    className="mt-2 w-full rounded-lg border border-gray-700 bg-gray-950 px-3 py-3 text-white"
                  />
                </label>

                <label className="text-sm text-gray-300">
                  Code expiry (optional)
                  <input
                    type="date"
                    value={validUntil}
                    onChange={(e) => setValidUntil(e.target.value)}
                    className="mt-2 w-full rounded-lg border border-gray-700 bg-gray-950 px-3 py-3 text-white"
                  />
                </label>
              </div>

              <button
                disabled={saving}
                className="mt-5 rounded-xl bg-yellow-400 px-5 py-3 font-bold text-black disabled:opacity-50"
              >
                {saving ? "Saving…" : "Create Affiliate"}
              </button>
            </form>
          )}

          {/* Creators and Codes */}
          <section className="mt-8 rounded-2xl border border-gray-800 bg-gray-900 p-5 sm:p-7">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xl font-bold">Creators & Codes</h2>
              <span className="text-sm text-gray-500">
                {partners.length} total
              </span>
            </div>

            {loading ? (
              <p className="py-8 text-gray-400">Loading…</p>
            ) : partners.length === 0 ? (
              <p className="py-8 text-gray-400">
                No affiliates yet. Use Add Affiliate to create the first creator.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[760px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-gray-800 text-gray-400">
                      <th className="px-3 py-3">Creator</th>
                      <th className="px-3 py-3">Code / Link</th>
                      <th className="px-3 py-3">Discount</th>
                      <th className="px-3 py-3">Commission</th>
                      <th className="px-3 py-3">Status</th>
                      <th className="px-3 py-3">Action</th>
                    </tr>
                  </thead>

                  <tbody>
                    {partners.map((p) => (
                      <tr
                        key={p.id}
                        className="border-b border-gray-800 align-top"
                      >
                        <td className="px-3 py-4">
                          <p className="font-semibold">{p.name}</p>
                          <p className="mt-1 text-gray-400">{p.email || "—"}</p>
                          <p className="text-gray-400">{p.phone || "—"}</p>
                        </td>

                        <td className="px-3 py-4">
                          {codeFor(p.id).length ? (
                            codeFor(p.id).map((c) => (
                              <div key={c.id} className="mb-3">
                                <p className="font-bold tracking-wide">{c.code}</p>

                                <a
                                  target="_blank"
                                  rel="noreferrer"
                                  className="break-all text-yellow-400 hover:underline"
                                  href={`https://dealstack.in/?ref=${encodeURIComponent(c.code)}`}
                                >
                                  dealstack.in/?ref={c.code}
                                </a>

                                <p className="mt-1 text-xs text-gray-500">
                                  {c.uses_count} uses
                                  {c.valid_until
                                    ? ` • expires ${new Date(c.valid_until).toLocaleDateString("en-IN")}`
                                    : ""}
                                </p>

                                <button
                                  onClick={() => void toggleCode(c)}
                                  className="mt-1 text-xs text-gray-400 underline"
                                >
                                  {c.status === "active"
                                    ? "Deactivate code"
                                    : "Activate code"}
                                </button>
                              </div>
                            ))
                          ) : (
                            <span className="text-gray-500">No code</span>
                          )}
                        </td>

                        <td className="px-3 py-4">
                          {codeFor(p.id).map((c) => (
                            <p key={c.id}>{c.discount_percent}%</p>
                          ))}
                        </td>

                        <td className="px-3 py-4">
                          {codeFor(p.id).map((c) => (
                            <p key={c.id}>{c.commission_percent}%</p>
                          ))}
                        </td>

                        <td className="px-3 py-4">
                          <span
                            className={`rounded-full px-2 py-1 text-xs ${
                              p.status === "active"
                                ? "bg-green-900/40 text-green-300"
                                : "bg-gray-800 text-gray-400"
                            }`}
                          >
                            {p.status}
                          </span>
                        </td>

                        <td className="px-3 py-4">
                          <button
                            onClick={() => void togglePartner(p)}
                            className="rounded-lg border border-gray-700 px-3 py-2 hover:border-yellow-400"
                          >
                            {p.status === "active" ? "Deactivate" : "Activate"}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* Commissions */}
          <section className="mt-8 rounded-2xl border border-gray-800 bg-gray-900 p-5 sm:p-7">
            <h2 className="mb-5 text-xl font-bold">Recent Affiliate Commissions</h2>

            {loading ? (
              <p className="text-gray-400">Loading…</p>
            ) : commissions.length === 0 ? (
              <p className="text-gray-400">
                No referred orders or commissions recorded yet.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[700px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-gray-800 text-gray-400">
                      <th className="px-3 py-3">Order</th>
                      <th className="px-3 py-3">Creator</th>
                      <th className="px-3 py-3">Order amount</th>
                      <th className="px-3 py-3">Commission</th>
                      <th className="px-3 py-3">Status</th>
                      <th className="px-3 py-3">Mark</th>
                    </tr>
                  </thead>

                  <tbody>
                    {commissions.map((c) => (
                      <tr key={c.id} className="border-b border-gray-800">
                        <td className="px-3 py-3">{c.order_id}</td>

                        <td className="px-3 py-3">
                          {partners.find((p) => p.id === c.partner_id)?.name ||
                            "Affiliate"}
                        </td>

                        <td className="px-3 py-3">{money(c.order_amount)}</td>

                        <td className="px-3 py-3 font-semibold">
                          {money(c.commission_amount)}
                        </td>

                        <td className="px-3 py-3 capitalize">{c.status}</td>

                        <td className="px-3 py-3">
                          {c.status !== "paid" && c.status !== "cancelled" ? (
                            <select
                              value={c.status}
                              onChange={(e) =>
                                void updateCommissionStatus(
                                  c,
                                  e.target.value as Commission["status"]
                                )
                              }
                              className="rounded-md border border-gray-700 bg-gray-950 p-2"
                            >
                              <option value="pending">Pending</option>
                              <option value="approved">Approved</option>
                              <option value="paid">Paid</option>
                              <option value="cancelled">Cancelled</option>
                            </select>
                          ) : (
                            <span className="text-gray-500">—</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <div className="mt-6 flex justify-end">
            <button
              onClick={() => void load()}
              className="rounded-xl border border-gray-700 px-4 py-2 text-sm hover:border-yellow-400"
            >
              Refresh data
            </button>
          </div>
        </div>
      </main>
    </ProtectedRoute>
  );
}
