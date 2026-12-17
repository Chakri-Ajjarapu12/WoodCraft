import { useCallback, useEffect, useRef, useState } from "react";
import { Camera, KeyRound, MapPin, Pencil, Plus, Trash2, UserRound } from "lucide-react";
import { useNavigate } from "react-router-dom";
import api from "../../services/api";
import { useAuth } from "../../context/AuthContext";

const emptyAddress = { fullName: "", phone: "", addressLine1: "", addressLine2: "", city: "", state: "", postalCode: "", country: "India", isDefault: false };

export default function Profile() {
  const { logout, refreshUser } = useAuth();
  const navigate = useNavigate();
  const fileInput = useRef(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [editingPersonal, setEditingPersonal] = useState(false);
  const [editingAbout, setEditingAbout] = useState(false);
  const [editingPassword, setEditingPassword] = useState(false);
  const [addressForm, setAddressForm] = useState(null);
  const [personal, setPersonal] = useState({});
  const [aboutMe, setAboutMe] = useState("");
  const [password, setPassword] = useState({ currentPassword: "", newPassword: "", confirmPassword: "" });
  const [preferences, setPreferences] = useState({});
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await api.get("/profile");
      const data = response.data.data;
      setProfile(data);
      setPersonal({ name: data.name || "", displayName: data.displayName || "", email: data.email || "", phone: data.phone || "", currentPassword: "" });
      setAboutMe(data.aboutMe || "");
      setPreferences(data.dashboardPreferences || {});
      await refreshUser();
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Your profile could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, [refreshUser]);

  useEffect(() => { load(); }, [load]);

  const save = async (patch, successMessage) => {
    setSaving(true);
    setNotice("");
    setError("");
    try {
      const response = await api.patch("/profile", patch);
      const data = response.data.data;
      setProfile(data);
      setPersonal({ name: data.name || "", displayName: data.displayName || "", email: data.email || "", phone: data.phone || "", currentPassword: "" });
      setAboutMe(data.aboutMe || "");
      setPreferences(data.dashboardPreferences || {});
      await refreshUser();
      setNotice(successMessage);
      return true;
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Changes could not be saved.");
      return false;
    } finally {
      setSaving(false);
    }
  };

  const handlePhoto = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 2 * 1024 * 1024) {
      setError("Choose a JPEG, PNG or WebP image smaller than 2 MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => save({ profilePicture: String(reader.result) }, "Profile picture updated.");
    reader.readAsDataURL(file);
  };

  const saveAddress = async (event) => {
    event.preventDefault();
    setSaving(true);
    setNotice("");
    setError("");
    try {
      if (addressForm.id) {
        await api.patch(`/addresses/${addressForm.id}`, addressForm);
      } else {
        await api.post("/addresses", addressForm);
      }
      setAddressForm(null);
      setNotice("Delivery address saved.");
      await load();
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Address could not be saved.");
    } finally {
      setSaving(false);
    }
  };

  const deleteAddress = async (id) => {
    if (!window.confirm("Delete this delivery address?")) return;
    try {
      await api.delete(`/addresses/${id}`);
      setNotice("Address deleted.");
      await load();
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Address could not be deleted.");
    }
  };

  const setDefaultAddress = async (id) => {
    try {
      await api.patch(`/addresses/${id}/default`);
      setNotice("Default address updated.");
      await load();
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Default address could not be updated.");
    }
  };

  const changePassword = async (event) => {
    event.preventDefault();
    setSaving(true);
    setNotice("");
    setError("");
    try {
      await api.post("/profile/password", password);
      setPassword({ currentPassword: "", newPassword: "", confirmPassword: "" });
      setEditingPassword(false);
      setNotice("Password changed successfully.");
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Password could not be changed.");
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate("/login", { replace: true });
  };

  if (loading) return <div className="mx-auto max-w-5xl px-5 py-16 text-sm text-[#81796F]">Loading your profile...</div>;
  if (!profile) return <div className="mx-auto max-w-5xl px-5 py-16"><p role="alert" className="rounded-xl bg-red-50 p-5 text-red-800">{error}</p></div>;

  return (
    <div className="mx-auto max-w-5xl px-5 py-10 lg:px-6">
      <div className="flex items-end justify-between gap-4">
        <div><p className="text-xs font-bold uppercase tracking-[0.22em] text-[#B58A50]">Account</p><h1 className="mt-2 text-4xl font-semibold text-[#493326]">My profile</h1></div>
        <button type="button" onClick={handleLogout} className="rounded-full border border-[#493326] px-4 py-2 text-sm font-bold text-[#493326]">Log out</button>
      </div>
      {notice && <p role="status" className="mt-5 rounded-xl border border-[#D8C79F] bg-[#F7F1E4] px-4 py-3 text-sm text-[#493326]">{notice}</p>}
      {error && <p role="alert" className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{error}</p>}

      <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_1fr]">
        <section className="rounded-2xl border border-[#E7DFCf] bg-white p-6">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-4">
              {profile.profilePicture
                ? <img src={profile.profilePicture} alt="" className="h-16 w-16 rounded-full object-cover" />
                : <div className="grid h-16 w-16 place-items-center rounded-full bg-[#493326] text-white"><UserRound size={26} /></div>}
              <div><p className="text-xs text-[#81796F]">Personal information</p><h2 className="mt-1 text-xl font-semibold text-[#493326]">{profile.displayName || profile.name}</h2></div>
            </div>
            <div className="flex gap-2">
              <button type="button" onClick={() => fileInput.current?.click()} className="grid h-10 w-10 place-items-center rounded-full border border-[#DED5C7] text-[#493326]" aria-label="Change profile picture"><Camera size={16} /></button>
              <button type="button" onClick={() => setEditingPersonal((value) => !value)} className="grid h-10 w-10 place-items-center rounded-full border border-[#DED5C7] text-[#493326]" aria-label="Edit profile"><Pencil size={16} /></button>
              <input ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp" onChange={handlePhoto} className="hidden" />
            </div>
          </div>
          {editingPersonal ? (
            <div className="mt-6 space-y-4 border-t border-[#E7DFCf] pt-5">
              {[["name", "Full name"], ["displayName", "Preferred display name"], ["phone", "Phone"], ["email", "Email"]].map(([key, label]) => (
                <label key={key} className="block text-sm font-semibold text-[#493326]">{label}<input value={personal[key] || ""} onChange={(event) => setPersonal((value) => ({ ...value, [key]: event.target.value }))} className="mt-2 w-full rounded-lg border border-[#DED5C7] px-3 py-2.5 font-normal" /></label>
              ))}
              {personal.email !== profile.email && <label className="block text-sm font-semibold text-[#493326]">Current password for email change<input type="password" value={personal.currentPassword} onChange={(event) => setPersonal((value) => ({ ...value, currentPassword: event.target.value }))} className="mt-2 w-full rounded-lg border border-[#DED5C7] px-3 py-2.5 font-normal" /></label>}
              <div className="flex gap-3"><button type="button" disabled={saving} onClick={() => save({ name: personal.name, displayName: personal.displayName, phone: personal.phone, ...(personal.email !== profile.email ? { email: personal.email, currentPassword: personal.currentPassword } : {}) }, "Personal information updated.").then((ok) => ok && setEditingPersonal(false))} className="rounded-full bg-[#493326] px-5 py-2.5 text-sm font-bold text-white disabled:opacity-50">Save</button><button type="button" onClick={() => setEditingPersonal(false)} className="rounded-full border border-[#DED5C7] px-5 py-2.5 text-sm font-bold">Cancel</button></div>
            </div>
          ) : <dl className="mt-6 space-y-4 border-t border-[#E7DFCf] pt-5 text-sm"><div className="flex justify-between gap-4"><dt className="text-[#81796F]">Email</dt><dd className="font-medium break-all">{profile.email || "Not provided"}</dd></div><div className="flex justify-between gap-4"><dt className="text-[#81796F]">Phone</dt><dd className="font-medium">{profile.phone || "Not provided"}</dd></div></dl>}
        </section>

        <section className="rounded-2xl border border-[#E7DFCf] bg-white p-6">
          <div className="flex items-center justify-between gap-4"><div><p className="text-xs text-[#81796F]">About Me</p><h2 className="mt-1 text-xl font-semibold text-[#493326]">Your story</h2></div><button type="button" onClick={() => setEditingAbout((value) => !value)} className="inline-flex items-center gap-2 text-sm font-bold text-[#493326]"><Pencil size={15} />Edit About Me</button></div>
          {editingAbout ? <div className="mt-5"><textarea value={aboutMe} maxLength={1000} onChange={(event) => setAboutMe(event.target.value)} rows={5} className="w-full rounded-lg border border-[#DED5C7] px-3 py-3 text-sm" /><div className="mt-3 flex gap-3"><button type="button" disabled={saving} onClick={() => save({ aboutMe }, "About Me updated.").then((ok) => ok && setEditingAbout(false))} className="rounded-full bg-[#493326] px-5 py-2.5 text-sm font-bold text-white disabled:opacity-50">Save</button><button type="button" onClick={() => { setAboutMe(profile.aboutMe || ""); setEditingAbout(false); }} className="rounded-full border border-[#DED5C7] px-5 py-2.5 text-sm font-bold">Cancel</button></div></div>
            : <p className="mt-5 text-sm leading-7 text-[#81796F]">{profile.aboutMe || "Every home has a story. Tell us a little about yourself and the pieces you love."}</p>}
        </section>

        <section className="rounded-2xl border border-[#E7DFCf] bg-white p-6 lg:col-span-2">
          <div className="flex items-center justify-between gap-4">
            <div><p className="text-xs text-[#81796F]">Dashboard preferences</p><h2 className="mt-1 text-xl font-semibold text-[#493326]">Personalize shortcuts</h2></div>
            <button type="button" disabled={saving} onClick={() => save({ dashboardPreferences: preferences }, "Dashboard preferences updated.")} className="rounded-full bg-[#493326] px-5 py-2.5 text-sm font-bold text-white disabled:opacity-50">Save preferences</button>
          </div>
          <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              ["showRecentOrders", "Recent orders"],
              ["showWishlist", "Wishlist shortcut"],
              ["showCart", "Cart shortcut"],
              ["compactStats", "Compact statistics"],
            ].map(([key, label]) => (
              <label key={key} className="flex items-center gap-3 rounded-xl border border-[#E7DFCf] px-4 py-3 text-sm text-[#493326]">
                <input type="checkbox" checked={preferences[key] !== false} onChange={(event) => setPreferences((value) => ({ ...value, [key]: event.target.checked }))} />
                {label}
              </label>
            ))}
          </div>
        </section>

        <section className="rounded-2xl border border-[#E7DFCf] bg-white p-6 lg:col-span-2">
          <div className="flex items-center justify-between"><div className="flex items-center gap-3"><MapPin size={20} className="text-[#B58A50]" /><h2 className="font-semibold text-[#493326]">Delivery addresses</h2></div><button type="button" onClick={() => setAddressForm({ ...emptyAddress })} className="inline-flex items-center gap-2 text-sm font-bold text-[#493326]"><Plus size={16} />Add address</button></div>
          {addressForm && <form onSubmit={saveAddress} className="mt-5 grid gap-3 rounded-xl border border-[#E7DFCf] bg-[#FBF9F5] p-4 sm:grid-cols-2">{[["fullName", "Full name"], ["phone", "Phone"], ["addressLine1", "Address line 1"], ["addressLine2", "Address line 2"], ["city", "City"], ["state", "State"], ["postalCode", "Postal code"], ["country", "Country"]].map(([key, label]) => <label key={key} className="text-sm font-semibold text-[#493326]">{label}<input required={["fullName", "phone", "addressLine1", "city", "state", "postalCode"].includes(key)} value={addressForm[key] || ""} onChange={(event) => setAddressForm((value) => ({ ...value, [key]: event.target.value }))} className="mt-1 w-full rounded-lg border border-[#DED5C7] bg-white px-3 py-2.5 font-normal" /></label>)}<label className="flex items-center gap-2 text-sm text-[#493326] sm:col-span-2"><input type="checkbox" checked={Boolean(addressForm.isDefault)} onChange={(event) => setAddressForm((value) => ({ ...value, isDefault: event.target.checked }))} />Use as default address</label><div className="flex gap-3 sm:col-span-2"><button type="submit" disabled={saving} className="rounded-full bg-[#493326] px-5 py-2.5 text-sm font-bold text-white">Save address</button><button type="button" onClick={() => setAddressForm(null)} className="rounded-full border border-[#DED5C7] px-5 py-2.5 text-sm font-bold">Cancel</button></div></form>}
          <div className="mt-5 space-y-3">{profile.addresses?.length ? profile.addresses.map((address) => <article key={address.id} className="rounded-xl border border-[#E7DFCf] p-4"><div className="flex flex-col justify-between gap-3 sm:flex-row"><address className="not-italic text-sm leading-6 text-[#81796F]"><strong className="text-[#493326]">{address.fullName}</strong>{address.isDefault && <span className="ml-2 rounded-full bg-[#F2EAD9] px-2 py-0.5 text-xs font-bold text-[#493326]">Default</span>}<br />{address.addressLine1}{address.addressLine2 ? `, ${address.addressLine2}` : ""}<br />{address.city}, {address.state} {address.postalCode}<br />{address.country} · {address.phone}</address><div className="flex items-start gap-2"><button type="button" onClick={() => setAddressForm(address)} className="rounded-full border border-[#DED5C7] px-3 py-2 text-xs font-bold">Edit</button>{!address.isDefault && <button type="button" onClick={() => setDefaultAddress(address.id)} className="rounded-full border border-[#DED5C7] px-3 py-2 text-xs font-bold">Set default</button>}<button type="button" onClick={() => deleteAddress(address.id)} aria-label={`Delete address for ${address.fullName}`} className="grid h-8 w-8 place-items-center rounded-full border border-[#DED5C7] text-red-700"><Trash2 size={14} /></button></div></div></article>) : <p className="text-sm text-[#81796F]">No saved delivery addresses yet.</p>}</div>
        </section>

        <section className="rounded-2xl border border-[#E7DFCf] bg-white p-6 lg:col-span-2">
          <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center"><div className="flex items-center gap-4"><div className="grid h-11 w-11 place-items-center rounded-full bg-[#F2EAD9] text-[#493326]"><KeyRound size={19} /></div><div><h2 className="font-semibold text-[#493326]">Change password</h2><p className="mt-1 text-sm text-[#81796F]">Use your current password to protect your account.</p></div></div><button type="button" onClick={() => setEditingPassword((value) => !value)} className="rounded-full border border-[#493326] px-5 py-2.5 text-sm font-bold text-[#493326]">Change password</button></div>
          {editingPassword && <form onSubmit={changePassword} className="mt-5 grid gap-3 sm:grid-cols-3">{[["currentPassword", "Current password"], ["newPassword", "New password"], ["confirmPassword", "Confirm password"]].map(([key, label]) => <label key={key} className="text-sm font-semibold text-[#493326]">{label}<input type="password" required value={password[key]} onChange={(event) => setPassword((value) => ({ ...value, [key]: event.target.value }))} className="mt-2 w-full rounded-lg border border-[#DED5C7] px-3 py-2.5 font-normal" /></label>)}<div className="flex gap-3 sm:col-span-3"><button type="submit" disabled={saving} className="rounded-full bg-[#493326] px-5 py-2.5 text-sm font-bold text-white">Save password</button><button type="button" onClick={() => setEditingPassword(false)} className="rounded-full border border-[#DED5C7] px-5 py-2.5 text-sm font-bold">Cancel</button></div></form>}
        </section>
      </div>
    </div>
  );
}
