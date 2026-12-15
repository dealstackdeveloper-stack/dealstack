"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { supabase } from "@/lib/supabase";
import toast from "react-hot-toast";

type CustomerOrder = {
  id: number;
  customer_name: string | null;
  customer_email: string | null;
  total_price: number | string | null;
  status: string | null;
  created_at: string | null;
};

type CustomerAddress = {
  id: string;
  user_id: string;
  full_name: string;
  phone: string;
  address_line1: string;
  address_line2: string | null;
  city: string;
  state: string;
  postal_code: string;
  country: string;
  is_default: boolean;
  created_at: string;
};

const emptyAddress = {
  full_name: "",
  phone: "",
  address_line1: "",
  address_line2: "",
  city: "",
  state: "",
  postal_code: "",
  country: "India",
  is_default: false,
};

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-[#101827] focus:ring-2 focus:ring-[#101827]/10";

function formatPrice(value: number | string | null) {
  return `₹${Number(value ?? 0).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
}

function formatDate(value: string | null) {
  if (!value) return "Date unavailable";
  return new Date(value).toLocaleString("en-IN", {
    day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit",
  });
}

export default function CustomerAccountPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [profileName, setProfileName] = useState("");
  const [profilePhone, setProfilePhone] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [profileFormOpen, setProfileFormOpen] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [orders, setOrders] = useState<CustomerOrder[]>([]);
  const [addresses, setAddresses] = useState<CustomerAddress[]>([]);
  const [loading, setLoading] = useState(true);
  const [loggingOut, setLoggingOut] = useState(false);
  const [savingAddress, setSavingAddress] = useState(false);
  const [showAddressForm, setShowAddressForm] = useState(false);
  const [editingAddressId, setEditingAddressId] = useState<string | null>(null);
  const [addressForm, setAddressForm] = useState(emptyAddress);
  const [userId, setUserId] = useState("");

  async function loadAddresses(forUserId = userId) {
    if (!forUserId) return;
    const { data, error } = await supabase
      .from("customer_addresses")
      .select("*")
      .eq("user_id", forUserId)
      .order("is_default", { ascending: false })
      .order("created_at", { ascending: false });
    if (error) {
      console.error("Address loading error:", error);
      toast.error("Unable to load saved addresses.");
      return;
    }
    setAddresses((data ?? []) as CustomerAddress[]);
  }

  useEffect(() => {
    let active = true;
    async function loadAccount() {
      try {
        const { data: { user }, error: userError } = await supabase.auth.getUser();
        if (!active) return;
        if (userError || !user) {
          router.replace("/customer-login");
          return;
        }
        setEmail(user.email ?? "");
        setUserId(user.id);
        setProfileName(String(user.user_metadata?.full_name ?? user.user_metadata?.name ?? ""));
        setProfilePhone(String(user.user_metadata?.phone ?? ""));
        setAvatarUrl(String(user.user_metadata?.avatar_url ?? ""));
        const [ordersResult, addressesResult] = await Promise.all([
          supabase.from("orders").select("id, customer_name, customer_email, total_price, status, created_at").eq("user_id", user.id).order("created_at", { ascending: false }),
          supabase.from("customer_addresses").select("*").eq("user_id", user.id).order("is_default", { ascending: false }).order("created_at", { ascending: false }),
        ]);
        if (!active) return;
        if (ordersResult.error) {
          console.error("Order history error:", ordersResult.error);
          toast.error("Unable to load your orders.");
        } else setOrders((ordersResult.data ?? []) as CustomerOrder[]);
        if (addressesResult.error) {
          console.error("Address loading error:", addressesResult.error);
          toast.error("Unable to load saved addresses.");
        } else setAddresses((addressesResult.data ?? []) as CustomerAddress[]);
      } catch (error) {
        console.error("Account loading error:", error);
        toast.error("Unable to load your account.");
      } finally {
        if (active) setLoading(false);
      }
    }
    void loadAccount();
    return () => { active = false; };
  }, [router]);

  async function handleSaveProfile(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fullName = profileName.trim();
    if (!fullName) {
      toast.error("Please enter your name.");
      return;
    }
    setSavingProfile(true);
    try {
      const { data, error } = await supabase.auth.updateUser({
        data: { full_name: fullName, name: fullName, phone: profilePhone.trim(), avatar_url: avatarUrl },
      });
      if (error) throw error;
      setProfileName(String(data.user.user_metadata?.full_name ?? fullName));
      setProfilePhone(String(data.user.user_metadata?.phone ?? profilePhone.trim()));
      setProfileFormOpen(false);
      toast.success("Your profile has been updated.");
    } catch (error) {
      console.error("Profile update error:", error);
      toast.error("Unable to update your profile.");
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleAvatarUpload(file?: File) {
    if (!file || !userId) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Please choose an image file.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Please choose an image smaller than 5 MB.");
      return;
    }
    setUploadingAvatar(true);
    try {
      const extension = file.name.split(".").pop()?.toLowerCase() || "jpg";
      const filePath = `${userId}/profile-${Date.now()}.${extension}`;
      const { error: uploadError } = await supabase.storage
        .from("avatars")
        .upload(filePath, file, { upsert: true, contentType: file.type });
      if (uploadError) throw uploadError;
      const { data } = supabase.storage.from("avatars").getPublicUrl(filePath);
      const nextAvatarUrl = data.publicUrl;
      const { error: metadataError } = await supabase.auth.updateUser({
        data: { avatar_url: nextAvatarUrl },
      });
      if (metadataError) throw metadataError;
      setAvatarUrl(nextAvatarUrl);
      toast.success("Profile picture updated.");
    } catch (error) {
      console.error("Avatar upload error:", error);
      toast.error('Could not upload the photo. Check that the public Supabase Storage bucket "avatars" is configured.');
    } finally {
      setUploadingAvatar(false);
    }
  }

  async function handleLogout() {
    setLoggingOut(true);
    const { error } = await supabase.auth.signOut();
    if (error) {
      console.error("Logout error:", error);
      toast.error("Unable to log out. Please try again.");
      setLoggingOut(false);
      return;
    }
    toast.success("Logged out successfully.");
    router.replace("/customer-login");
    router.refresh();
  }

  function startAddAddress() {
    setEditingAddressId(null);
    setAddressForm(emptyAddress);
    setShowAddressForm(true);
  }

  function startEditAddress(address: CustomerAddress) {
    setEditingAddressId(address.id);
    setAddressForm({
      full_name: address.full_name,
      phone: address.phone,
      address_line1: address.address_line1,
      address_line2: address.address_line2 ?? "",
      city: address.city,
      state: address.state,
      postal_code: address.postal_code,
      country: address.country,
      is_default: address.is_default,
    });
    setShowAddressForm(true);
  }

  function updateAddressField(field: keyof typeof emptyAddress, value: string | boolean) {
    setAddressForm((current) => ({ ...current, [field]: value }));
  }

  async function handleSaveAddress(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) {
      toast.error("Please log in again.");
      router.replace("/customer-login");
      return;
    }
    if (!addressForm.full_name.trim() || !addressForm.phone.trim() || !addressForm.address_line1.trim() || !addressForm.city.trim() || !addressForm.state.trim() || !addressForm.postal_code.trim() || !addressForm.country.trim()) {
      toast.error("Please complete all required address fields.");
      return;
    }
    setSavingAddress(true);
    try {
      if (addressForm.is_default) {
        const { error } = await supabase.from("customer_addresses").update({ is_default: false }).eq("user_id", user.id);
        if (error) {
          console.error("Default address update error:", error);
          toast.error("Unable to update the default address.");
          return;
        }
      }
      const addressData = {
        full_name: addressForm.full_name.trim(), phone: addressForm.phone.trim(),
        address_line1: addressForm.address_line1.trim(), address_line2: addressForm.address_line2.trim() || null,
        city: addressForm.city.trim(), state: addressForm.state.trim(), postal_code: addressForm.postal_code.trim(),
        country: addressForm.country.trim(), is_default: addressForm.is_default,
      };
      const result = editingAddressId
        ? await supabase.from("customer_addresses").update(addressData).eq("id", editingAddressId).eq("user_id", user.id)
        : await supabase.from("customer_addresses").insert({ ...addressData, user_id: user.id });
      if (result.error) {
        console.error("Address save error:", result.error);
        toast.error("Unable to save the address.");
        return;
      }
      toast.success(editingAddressId ? "Address updated successfully." : "Address saved successfully.");
      setShowAddressForm(false);
      setEditingAddressId(null);
      setAddressForm(emptyAddress);
      await loadAddresses(user.id);
    } catch (error) {
      console.error("Address save error:", error);
      toast.error("Something went wrong while saving the address.");
    } finally {
      setSavingAddress(false);
    }
  }

  async function handleDeleteAddress(id: string) {
    if (!window.confirm("Are you sure you want to delete this address?")) return;
    const { error } = await supabase.from("customer_addresses").delete().eq("id", id).eq("user_id", userId);
    if (error) {
      console.error("Address deletion error:", error);
      toast.error("Unable to delete the address.");
      return;
    }
    toast.success("Address deleted.");
    await loadAddresses();
  }

  async function handleSetDefault(id: string) {
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) {
      toast.error("Please log in again.");
      return;
    }
    const { error: resetError } = await supabase.from("customer_addresses").update({ is_default: false }).eq("user_id", user.id);
    if (resetError) {
      toast.error("Unable to update the default address.");
      return;
    }
    const { error } = await supabase.from("customer_addresses").update({ is_default: true }).eq("id", id).eq("user_id", user.id);
    if (error) {
      console.error("Default address error:", error);
      toast.error("Unable to set the default address.");
      return;
    }
    toast.success("Default address updated.");
    await loadAddresses(user.id);
  }

  const totalSpent = useMemo(() => orders.reduce((sum, order) => sum + Number(order.total_price ?? 0), 0), [orders]);

  if (loading) {
    return <><Navbar /><main className="flex min-h-[60vh] items-center justify-center bg-white px-5 text-slate-700"><p>Loading your account...</p></main><Footer /></>;
  }

  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-white text-slate-900">
        <section className="bg-[#101827] text-white">
          <div className="mx-auto flex max-w-7xl flex-col gap-5 px-5 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-8 sm:py-10">
            <div className="flex min-w-0 items-center gap-4 sm:gap-5">
              <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-full border-2 border-white/25 bg-white/10 sm:h-24 sm:w-24">
                {avatarUrl ? (
                  <img src={avatarUrl} alt="Your profile" className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-3xl font-bold text-white">
                    {(profileName || email || "D").charAt(0).toUpperCase()}
                  </div>
                )}
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-yellow-400">Your Dealstack account</p>
                <h1 className="mt-2 truncate text-2xl font-black tracking-tight sm:text-4xl">{profileName || "Welcome to Dealstack"}</h1>
                <p className="mt-1 break-all text-sm text-slate-300">{email}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button type="button" onClick={() => setProfileFormOpen((open) => !open)} className="rounded-lg bg-yellow-400 px-4 py-2 text-sm font-bold text-black transition hover:bg-yellow-300">{profileFormOpen ? "Close profile editor" : "Edit Profile"}</button>
                  <label className="cursor-pointer rounded-lg border border-white/25 px-4 py-2 text-sm font-semibold text-white transition hover:bg-white/10">
                    {uploadingAvatar ? "Uploading..." : "Change Photo"}
                    <input type="file" accept="image/*" className="hidden" disabled={uploadingAvatar} onChange={(event) => { void handleAvatarUpload(event.target.files?.[0]); event.currentTarget.value = ""; }} />
                  </label>
                </div>
              </div>
            </div>
            <button onClick={handleLogout} disabled={loggingOut} className="rounded-xl border border-white/20 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/10 disabled:opacity-50">
              {loggingOut ? "Logging out..." : "Log Out"}
            </button>
          </div>
        </section>

        <div className="mx-auto max-w-7xl px-5 py-8 sm:px-8 sm:py-10">
          {profileFormOpen && (
            <form onSubmit={handleSaveProfile} className="mb-8 rounded-2xl border border-slate-200 bg-slate-50 p-5 sm:p-6">
              <div className="mb-4">
                <h2 className="text-xl font-black text-[#101827]">Personal details</h2>
                <p className="mt-1 text-sm text-slate-600">Keep your contact information up to date for a smoother checkout.</p>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="text-sm font-semibold text-slate-700">Full name
                  <input value={profileName} onChange={(event) => setProfileName(event.target.value)} autoComplete="name" required className={`${inputClass} mt-2`} placeholder="Your full name" />
                </label>
                <label className="text-sm font-semibold text-slate-700">Phone number
                  <input value={profilePhone} onChange={(event) => setProfilePhone(event.target.value)} autoComplete="tel" type="tel" className={`${inputClass} mt-2`} placeholder="Your phone number" />
                </label>
                <label className="text-sm font-semibold text-slate-700 sm:col-span-2">Email address
                  <input value={email} readOnly className={`${inputClass} mt-2 cursor-not-allowed bg-slate-100`} />
                  <span className="mt-1 block text-xs font-normal text-slate-500">Email is managed by your sign-in account.</span>
                </label>
              </div>
              <div className="mt-5 flex flex-wrap gap-3">
                <button type="submit" disabled={savingProfile} className="rounded-xl bg-yellow-400 px-5 py-3 text-sm font-bold text-black transition hover:bg-yellow-300 disabled:opacity-50">{savingProfile ? "Saving..." : "Save Personal Details"}</button>
                <button type="button" onClick={() => setProfileFormOpen(false)} className="rounded-xl border border-slate-300 px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-white">Cancel</button>
              </div>
            </form>
          )}

          <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <p className="text-sm font-medium text-slate-500">Total Orders</p>
              <p className="mt-2 text-3xl font-black text-[#101827]">{orders.length}</p>
              <p className="mt-1 text-xs text-slate-500">Orders placed through your account</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <p className="text-sm font-medium text-slate-500">Total Order Value</p>
              <p className="mt-2 text-3xl font-black text-[#101827]">{formatPrice(totalSpent)}</p>
              <p className="mt-1 text-xs text-slate-500">Combined value of recorded orders</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <p className="text-sm font-medium text-slate-500">Saved Addresses</p>
              <p className="mt-2 text-3xl font-black text-[#101827]">{addresses.length}</p>
              <p className="mt-1 text-xs text-slate-500">Delivery locations in your account</p>
            </div>
          </section>

          <section className="mt-10">
            <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-slate-500">Delivery information</p>
                <h2 className="mt-1 text-2xl font-black text-[#101827]">Saved Addresses</h2>
                <p className="mt-1 text-sm text-slate-600">Manage the addresses used during checkout.</p>
              </div>
              <button type="button" onClick={startAddAddress} className="rounded-xl bg-yellow-400 px-5 py-3 text-sm font-bold text-black transition hover:bg-yellow-300">+ Add Address</button>
            </div>

            {showAddressForm && (
              <form onSubmit={handleSaveAddress} className="mb-5 rounded-2xl border border-slate-200 bg-slate-50 p-5 sm:p-6">
                <div className="mb-5 flex items-center justify-between gap-3">
                  <h3 className="text-lg font-bold text-[#101827]">{editingAddressId ? "Edit Address" : "Add a New Address"}</h3>
                  <button type="button" onClick={() => { setShowAddressForm(false); setEditingAddressId(null); setAddressForm(emptyAddress); }} className="text-sm font-semibold text-slate-500 hover:text-slate-900">Close</button>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <input required placeholder="Full Name" autoComplete="name" value={addressForm.full_name} onChange={(e) => updateAddressField("full_name", e.target.value)} className={inputClass} />
                  <input required type="tel" placeholder="Phone Number" autoComplete="tel" value={addressForm.phone} onChange={(e) => updateAddressField("phone", e.target.value)} className={inputClass} />
                  <input required placeholder="Address Line 1 / House, Street" autoComplete="address-line1" value={addressForm.address_line1} onChange={(e) => updateAddressField("address_line1", e.target.value)} className={`${inputClass} sm:col-span-2`} />
                  <input placeholder="Address Line 2 (Optional)" autoComplete="address-line2" value={addressForm.address_line2} onChange={(e) => updateAddressField("address_line2", e.target.value)} className={`${inputClass} sm:col-span-2`} />
                  <input required placeholder="City" autoComplete="address-level2" value={addressForm.city} onChange={(e) => updateAddressField("city", e.target.value)} className={inputClass} />
                  <input required placeholder="State" autoComplete="address-level1" value={addressForm.state} onChange={(e) => updateAddressField("state", e.target.value)} className={inputClass} />
                  <input required placeholder="PIN Code" autoComplete="postal-code" value={addressForm.postal_code} onChange={(e) => updateAddressField("postal_code", e.target.value)} className={inputClass} />
                  <input required placeholder="Country" autoComplete="country-name" value={addressForm.country} onChange={(e) => updateAddressField("country", e.target.value)} className={inputClass} />
                </div>
                <label className="mt-4 flex items-center gap-3 text-sm text-slate-700"><input type="checkbox" checked={addressForm.is_default} onChange={(e) => updateAddressField("is_default", e.target.checked)} className="h-4 w-4 accent-yellow-400" /> Set as my default shipping address</label>
                <div className="mt-5 flex flex-wrap gap-3">
                  <button type="submit" disabled={savingAddress} className="rounded-xl bg-yellow-400 px-5 py-3 text-sm font-bold text-black hover:bg-yellow-300 disabled:opacity-50">{savingAddress ? "Saving..." : "Save Address"}</button>
                  <button type="button" onClick={() => { setShowAddressForm(false); setEditingAddressId(null); setAddressForm(emptyAddress); }} className="rounded-xl border border-slate-300 px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-white">Cancel</button>
                </div>
              </form>
            )}

            {addresses.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-6 py-10 text-center">
                <h3 className="font-bold text-[#101827]">No saved addresses yet</h3>
                <p className="mt-2 text-sm text-slate-600">Add an address to make your next checkout faster.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {addresses.map((address) => (
                  <article key={address.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                    <div className="flex items-start justify-between gap-3">
                      <div><h3 className="font-bold text-[#101827]">{address.full_name}</h3><p className="mt-1 text-sm text-slate-600">{address.phone}</p></div>
                      {address.is_default && <span className="shrink-0 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">Default</span>}
                    </div>
                    <p className="mt-4 whitespace-pre-line text-sm leading-6 text-slate-600">{address.address_line1}{address.address_line2 ? `\n${address.address_line2}` : ""}{`\n${address.city}, ${address.state} ${address.postal_code}\n${address.country}`}</p>
                    <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 border-t border-slate-100 pt-4">
                      <button type="button" onClick={() => startEditAddress(address)} className="text-sm font-semibold text-[#101827] hover:underline">Edit</button>
                      {!address.is_default && <button type="button" onClick={() => handleSetDefault(address.id)} className="text-sm font-semibold text-[#101827] hover:underline">Set as Default</button>}
                      <button type="button" onClick={() => handleDeleteAddress(address.id)} className="text-sm font-semibold text-red-600 hover:underline">Delete</button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>

          <section className="mt-12">
            <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div><p className="text-xs font-bold uppercase tracking-[0.16em] text-slate-500">Your purchases</p><h2 className="mt-1 text-2xl font-black text-[#101827]">Order History</h2><p className="mt-1 text-sm text-slate-600">Track your orders and access their confirmations.</p></div>
              <Link href="/products" className="text-sm font-bold text-[#101827] underline underline-offset-4 hover:text-slate-600">Continue Shopping</Link>
            </div>
            {orders.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-6 py-10 text-center"><h3 className="font-bold text-[#101827]">No orders yet</h3><p className="mt-2 text-sm text-slate-600">Your orders will appear here after you place an order while logged in.</p><Link href="/products" className="mt-5 inline-flex rounded-xl bg-yellow-400 px-5 py-3 text-sm font-bold text-black hover:bg-yellow-300">Start Shopping</Link></div>
            ) : (
              <div className="space-y-4">
                {orders.map((order) => (
                  <article key={order.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-slate-300 sm:p-6">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-[1.2fr_1fr_auto] sm:items-center">
                      <div><p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Order ID</p><p className="mt-1 text-lg font-black text-[#101827]">#DS{String(order.id).padStart(4, "0")}</p><p className="mt-1 text-sm text-slate-500">{formatDate(order.created_at)}</p></div>
                      <div><p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Order Status</p><span className="mt-2 inline-flex rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-semibold text-slate-700">{order.status || "Pending"}</span></div>
                      <div className="sm:text-right"><p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Order Total</p><p className="mt-1 text-xl font-black text-[#101827]">{formatPrice(order.total_price)}</p></div>
                    </div>
                    <div className="mt-5 flex flex-wrap gap-3 border-t border-slate-100 pt-4">
                      <Link href={`/account/orders/${order.id}`} className="rounded-xl bg-yellow-400 px-5 py-2.5 text-sm font-bold text-black transition hover:bg-yellow-300">View Details</Link>
                      <Link href={`/account/orders/${order.id}?download=1`} className="rounded-xl border border-slate-300 px-5 py-2.5 text-sm font-semibold text-[#101827] transition hover:border-[#101827] hover:bg-slate-50">Download Order PDF</Link>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>
      </main>
      <Footer />
    </>
  );
}
