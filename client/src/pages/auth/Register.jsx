import { useState } from "react";
import { Eye, EyeOff, LoaderCircle } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

export default function Register() {
  const [form,setForm]=useState({name:"",email:"",phone:"",password:"",confirmPassword:""});
  const [show,setShow]=useState(false);
  const [errors,setErrors]=useState({});
  const [message,setMessage]=useState("");
  const [loading,setLoading]=useState(false);
  const navigate=useNavigate();
  const {register}=useAuth();

  const validate=()=>{
    const next={};
    if(!form.name.trim())next.name="Full name is required.";
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email))next.email="Enter a valid email address.";
    if(!/^\+?\d{10,15}$/.test(form.phone.replace(/[\s()-]/g,"")))next.phone="Enter a valid phone number.";
    if(!/(?=.*[A-Z])(?=.*[a-z])(?=.*\d).{8,}/.test(form.password))next.password="Use 8 characters with uppercase, lowercase and a number.";
    if(form.password!==form.confirmPassword)next.confirmPassword="Passwords do not match.";
    return next;
  };

  const submit=async(event)=>{
    event.preventDefault();
    const next=validate();setErrors(next);setMessage("");
    if(Object.keys(next).length)return;
    setLoading(true);
    try{
      await register(form);
      navigate("/",{replace:true});
    }catch(error){
      setMessage(error.response?.data?.message||"Registration could not be completed.");
      setErrors(error.response?.data?.errors||{});
    }finally{setLoading(false);}
  };

  const update=(key,value)=>setForm((current)=>({...current,[key]:value}));

  return (
    <main className="grid min-h-screen lg:grid-cols-2">
      <section className="relative hidden overflow-hidden lg:block"><img src="https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1400&q=90" alt="Handcrafted furniture" className="h-full w-full object-cover"/><div className="absolute inset-0 bg-gradient-to-t from-[#493326]/90 to-transparent"/></section>
      <section className="flex items-center justify-center bg-[#FAF8F3] px-6 py-10"><div className="w-full max-w-md"><Link to="/" className="text-2xl font-bold text-[#493326]">WOOD<span className="text-[#B58A50]">CRAFT</span></Link><h1 className="mt-8 text-4xl font-semibold text-[#493326]">Create account</h1><p className="mt-3 text-[#81796F]">Register a customer account. Admin and worker roles are not available publicly.</p>{message&&<p role="alert" className="mt-5 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{message}</p>}<form onSubmit={submit} className="mt-7 space-y-4">
        {[["name","Full name","text"],["email","Email","email"],["phone","Phone number","tel"]].map(([key,label,type])=><label key={key} className="block text-sm font-semibold">{label}<input type={type} value={form[key]} onChange={(event)=>update(key,event.target.value)} className={`mt-2 w-full rounded-lg border bg-white px-4 py-3 font-normal outline-none ${errors[key]?"border-red-500":"border-[#DED5C7]"}`}/>{errors[key]&&<span className="mt-1 block text-xs font-normal text-red-600">{errors[key]}</span>}</label>)}
        <label className="block text-sm font-semibold">Password<div className="relative mt-2"><input type={show?"text":"password"} value={form.password} onChange={(event)=>update("password",event.target.value)} className={`w-full rounded-lg border bg-white px-4 py-3 pr-12 font-normal outline-none ${errors.password?"border-red-500":"border-[#DED5C7]"}`}/><button type="button" onClick={()=>setShow((current)=>!current)} className="absolute right-4 top-3 text-[#81796F]" aria-label="Toggle password">{show?<EyeOff size={18}/>:<Eye size={18}/>}</button></div>{errors.password&&<span className="mt-1 block text-xs font-normal text-red-600">{errors.password}</span>}</label>
        <label className="block text-sm font-semibold">Confirm password<input type={show?"text":"password"} value={form.confirmPassword} onChange={(event)=>update("confirmPassword",event.target.value)} className={`mt-2 w-full rounded-lg border bg-white px-4 py-3 font-normal outline-none ${errors.confirmPassword?"border-red-500":"border-[#DED5C7]"}`}/>{errors.confirmPassword&&<span className="mt-1 block text-xs font-normal text-red-600">{errors.confirmPassword}</span>}</label>
        <button disabled={loading} className="flex w-full items-center justify-center gap-2 rounded-full bg-[#493326] px-5 py-3.5 text-sm font-bold text-white">{loading&&<LoaderCircle size={17} className="animate-spin"/>}{loading?"Creating account...":"Create account"}</button>
      </form><p className="mt-6 text-center text-sm text-[#81796F]">Already have an account? <Link to="/login" className="font-bold text-[#493326]">Sign in</Link></p></div></section>
    </main>
  );
}
