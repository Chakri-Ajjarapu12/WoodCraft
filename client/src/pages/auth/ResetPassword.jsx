import { useState } from "react";
import { LoaderCircle } from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import api from "../../services/api";

export default function ResetPassword() {
  const location=useLocation();
  const navigate=useNavigate();
  const challengeId=location.state?.challengeId;
  const devOtp=location.state?.devOtp;
  const target=location.state?.target;
  const [otp,setOtp]=useState(devOtp?String(devOtp):"");
  const [password,setPassword]=useState("");
  const [confirmPassword,setConfirmPassword]=useState("");
  const [message,setMessage]=useState("");
  const [errors,setErrors]=useState({});
  const [loading,setLoading]=useState(false);

  const submit=async(event)=>{
    event.preventDefault();
    const next={};
    if(!/^\d{6}$/.test(otp))next.otp="Enter the 6-digit reset code.";
    if(!/(?=.*[A-Z])(?=.*[a-z])(?=.*\d).{8,}/.test(password))next.password="Use 8 characters with uppercase, lowercase and a number.";
    if(password!==confirmPassword)next.confirmPassword="Passwords do not match.";
    setErrors(next);setMessage("");
    if(Object.keys(next).length||!challengeId)return;
    setLoading(true);
    try{
      await api.post("/auth/reset-password",{challengeId,otp,password,confirmPassword});
      setMessage("Password reset successful. Continue to sign in.");
      setTimeout(()=>navigate("/login",{replace:true}),700);
    }catch(requestError){setMessage(requestError.response?.data?.message||"Password reset could not be completed.");}
    finally{setLoading(false);}
  };

  return (
    <main className="grid min-h-screen place-items-center bg-[#FAF8F3] px-5">
      <form onSubmit={submit} className="w-full max-w-md rounded-2xl border border-[#E7DFCf] bg-white p-8">
        <Link to="/login" className="text-2xl font-bold text-[#493326]">WOOD<span className="text-[#B58A50]">CRAFT</span></Link>
        <h1 className="mt-8 text-3xl font-semibold text-[#493326]">Create new password</h1>
        {devOtp&&<p className="mt-4 rounded-lg bg-[#F2EAD9] px-3 py-2 text-xs text-[#493326]">Development OTP: {devOtp}</p>}
        {target&&<p className="mt-3 text-sm text-[#81796F]">Reset code sent to {target}</p>}
        <label className="mt-6 block text-sm font-semibold">Reset code<input inputMode="numeric" maxLength="6" value={otp} onChange={(event)=>setOtp(event.target.value.replace(/\D/g,""))} className="mt-2 w-full rounded-lg border border-[#DED5C7] px-4 py-3"/></label>{errors.otp&&<p className="mt-1 text-xs text-red-600">{errors.otp}</p>}
        <label className="mt-5 block text-sm font-semibold">New password<input type="password" value={password} onChange={(event)=>setPassword(event.target.value)} className="mt-2 w-full rounded-lg border border-[#DED5C7] px-4 py-3"/></label>{errors.password&&<p className="mt-1 text-xs text-red-600">{errors.password}</p>}
        <label className="mt-5 block text-sm font-semibold">Confirm password<input type="password" value={confirmPassword} onChange={(event)=>setConfirmPassword(event.target.value)} className="mt-2 w-full rounded-lg border border-[#DED5C7] px-4 py-3"/></label>{errors.confirmPassword&&<p className="mt-1 text-xs text-red-600">{errors.confirmPassword}</p>}
        {message&&<p className="mt-4 rounded-lg bg-[#F2EAD9] p-3 text-sm text-[#493326]">{message}</p>}
        <button disabled={loading||!challengeId} className="mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-[#493326] px-5 py-3.5 text-sm font-bold text-white">{loading&&<LoaderCircle size={17} className="animate-spin"/>}Reset password</button>
      </form>
    </main>
  );
}
