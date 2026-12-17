import { useState } from "react";
import { LoaderCircle } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import api from "../../services/api";

export default function ForgotPassword() {
  const [identity,setIdentity]=useState("");
  const [loading,setLoading]=useState(false);
  const [message,setMessage]=useState("");
  const [error,setError]=useState("");
  const navigate=useNavigate();


  const submit=async(event)=>{
    event.preventDefault();
    if(!identity.trim()){setError("Email or phone number is required.");return;}
    setLoading(true);setError("");setMessage("");
    try{
      const response=await api.post("/auth/forgot-password",{identity});
      setMessage("If an account is available, password reset instructions have been prepared.");
      if(response.data.data?.challengeId){
        navigate("/reset-password",{state:{challengeId:response.data.data.challengeId,devOtp:response.data.data.devOtp,target:response.data.data.target}});
      }
    }catch(requestError){setError(requestError.response?.data?.message||"Unable to process the request.");}
    finally{setLoading(false);}
  };

  return (
    <main className="grid min-h-screen place-items-center bg-[#FAF8F3] px-5">
      <div className="w-full max-w-md rounded-2xl border border-[#E7DFCf] bg-white p-8">
        <Link to="/login" className="text-2xl font-bold text-[#493326]">WOOD<span className="text-[#B58A50]">CRAFT</span></Link>
        <h1 className="mt-8 text-3xl font-semibold text-[#493326]">Reset password</h1>
        <form onSubmit={submit} className="mt-6"><label className="text-sm font-semibold">Email or phone<input value={identity} onChange={(event)=>setIdentity(event.target.value)} className="mt-2 w-full rounded-lg border border-[#DED5C7] px-4 py-3 font-normal outline-none"/></label>{error&&<p className="mt-3 text-sm text-red-600">{error}</p>}{message&&<p className="mt-3 rounded-lg bg-[#F2EAD9] p-3 text-sm text-[#493326]">{message}</p>}<button disabled={loading} className="mt-5 flex w-full items-center justify-center gap-2 rounded-full bg-[#493326] px-5 py-3.5 text-sm font-bold text-white">{loading&&<LoaderCircle size={17} className="animate-spin"/>}Send reset code</button></form>
        <Link to="/login" className="mt-6 block text-center text-sm font-bold text-[#493326]">Back to sign in</Link>
      </div>
    </main>
  );
}
