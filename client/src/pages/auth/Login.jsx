import { useState } from "react";
import { Eye, EyeOff, LoaderCircle } from "lucide-react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

export default function Login() {
  const [identity, setIdentity] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const validateIdentity = (value) => {
    const trimmed = value.trim();
    if (!trimmed) return "Email or phone number is required.";
    if (trimmed.includes("@") && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) return "Enter a valid email address.";
    if (!trimmed.includes("@") && !/^\+?\d{10,15}$/.test(trimmed.replace(/[\s()-]/g, ""))) return "Enter a valid phone number.";
    return "";
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const nextErrors = {};
    const identityError = validateIdentity(identity);
    if (identityError) nextErrors.identity = identityError;
    if (!password) nextErrors.password = "Password is required.";
    setErrors(nextErrors);
    setMessage("");
    if (Object.keys(nextErrors).length) return;

    setLoading(true);
    try {
      const user = await login(identity.trim(), password, rememberMe);
      const returnTo = location.state?.from;
      if (returnTo) navigate(returnTo, { replace: true });
      else if (user.role === "ADMIN") navigate("/admin/dashboard", { replace: true });
      else if (user.role === "WORKER") navigate("/worker/dashboard", { replace: true });
      else navigate("/", { replace: true });
    } catch (error) {
      setMessage(error.response?.data?.message || "Unable to sign in. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#FAF8F3] lg:grid lg:grid-cols-[minmax(420px,0.95fr)_minmax(520px,1.05fr)]">
      <section className="relative hidden min-h-screen overflow-hidden lg:block">
        <img src="https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?auto=format&fit=crop&w=1600&q=90" alt="Premium wooden furniture" className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#493326]/95 via-[#493326]/35 to-[#493326]/10" />
        <div className="absolute inset-x-0 bottom-0 p-12 xl:p-16">
          <Link to="/" className="inline-flex text-2xl font-bold tracking-[0.08em] text-white">WOOD<span className="text-[#D8C3A5]">CRAFT</span></Link>
          <blockquote className="mt-16 max-w-lg"><p className="text-3xl font-semibold leading-tight text-white xl:text-4xl">Furniture made for the way you live.</p><p className="mt-5 max-w-md text-sm leading-6 text-white/75">Thoughtfully crafted pieces, honest materials and details shaped around your home.</p></blockquote>
        </div>
      </section>
      <section className="relative flex min-h-screen items-center justify-center px-5 py-8 sm:px-10 lg:px-12">
        <div className="relative w-full max-w-[440px]">
          <Link to="/" className="text-[22px] font-bold tracking-[0.06em] text-[#493326] lg:hidden">WOOD<span className="text-[#B58A50]">CRAFT</span></Link>
          <div className="mt-10 lg:mt-0"><p className="text-xs font-bold uppercase tracking-[0.22em] text-[#B58A50]">Member access</p><h1 className="mt-3 text-4xl font-semibold text-[#292521]">Welcome back</h1><p className="mt-3 text-sm leading-6 text-[#81796F]">Sign in to manage your orders, saved pieces and custom furniture.</p></div>
          {message && <div role="alert" className="mt-5 rounded-xl border border-[#D8C3A5] bg-[#F2EAD9] px-4 py-3 text-sm text-[#493326]">{message}</div>}
          <form onSubmit={handleSubmit} className="mt-7 space-y-5" noValidate>
            <div><label htmlFor="login-identity" className="text-sm font-semibold">Email or phone number</label><input id="login-identity" value={identity} onChange={(event)=>{setIdentity(event.target.value);setErrors((current)=>({...current,identity:undefined}))}} placeholder="Enter email or phone number" autoComplete="username" className={`mt-2 w-full rounded-xl border bg-white px-4 py-3.5 text-sm outline-none ${errors.identity?"border-red-500":"border-[#DED5C7] focus:border-[#493326]"}`}/>{errors.identity&&<p className="mt-2 text-xs text-red-600">{errors.identity}</p>}</div>
            <div><label htmlFor="login-password" className="text-sm font-semibold">Password</label><div className="relative mt-2"><input id="login-password" type={showPassword?"text":"password"} value={password} onChange={(event)=>{setPassword(event.target.value);setErrors((current)=>({...current,password:undefined}))}} placeholder="Enter your password" autoComplete="current-password" className={`w-full rounded-xl border bg-white px-4 py-3.5 pr-12 text-sm outline-none ${errors.password?"border-red-500":"border-[#DED5C7] focus:border-[#493326]"}`}/><button type="button" onClick={()=>setShowPassword((current)=>!current)} className="absolute right-3.5 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center text-[#81796F]" aria-label={showPassword?"Hide password":"Show password"}>{showPassword?<EyeOff size={18}/>:<Eye size={18}/>}</button></div>{errors.password&&<p className="mt-2 text-xs text-red-600">{errors.password}</p>}</div>
            <div className="flex items-center justify-between gap-4 text-sm"><label className="flex cursor-pointer items-center gap-2.5 text-[#81796F]"><input type="checkbox" checked={rememberMe} onChange={(event)=>setRememberMe(event.target.checked)} className="h-4 w-4 accent-[#493326]"/>Remember me</label><Link to="/forgot-password" className="font-semibold text-[#493326]">Forgot password?</Link></div>
            <button type="submit" disabled={loading} className="flex w-full items-center justify-center gap-2 rounded-full bg-[#493326] px-5 py-3.5 text-sm font-bold text-white disabled:opacity-70">{loading&&<LoaderCircle size={17} className="animate-spin"/>}{loading?"Signing in...":"Sign in"}</button>
          </form>
          <p className="mt-7 text-center text-sm text-[#81796F]">New to WoodCraft? <Link to="/register" className="font-bold text-[#493326]">Create account</Link></p>
        </div>
      </section>
    </main>
  );
}
