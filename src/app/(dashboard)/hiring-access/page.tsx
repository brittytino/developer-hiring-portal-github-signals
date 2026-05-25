"use client";

import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { MotionDiv } from "@/components/dashboard/motion-wrapper";
import { Lock, Check, FileText, Send, ArrowLeft, ExternalLink, ShieldCheck, Mail, Building, Globe, Linkedin, Info, Shield } from "lucide-react";
import { useState, useEffect } from "react";
import { submitHiringAccessRequest, getMyHiringAccessRequest } from "@/actions/hiring-access-actions";
import { toast } from "sonner";

export default function HiringAccessPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [existing, setExisting] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/login");
    } else if (status === "authenticated") {
      if (session?.user?.role === "hr" || session?.user?.role === "admin") {
        router.push("/hr/dashboard");
      } else {
        getMyHiringAccessRequest().then(res => {
          setExisting(res);
          setLoading(false);
        }).catch(err => {
          console.error(err);
          setLoading(false);
        });
      }
    }
  }, [status, session, router]);

  if (status === "loading" || loading) {
    return (
      <div className="p-8 flex items-center justify-center min-h-screen bg-[#fafafa] dark:bg-slate-950">
        <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  async function handleSubmit(formData: FormData) {
    setSubmitting(true);
    try {
      await submitHiringAccessRequest(formData);
      const updated = await getMyHiringAccessRequest();
      toast.success("Request submitted successfully!");
      setExisting(updated);
    } catch (err: any) {
      toast.error(err.message || "An error occurred");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="h-screen w-full bg-[#fafafa] dark:bg-slate-950 font-sans text-slate-900 dark:text-slate-100 overflow-hidden flex flex-col p-6 md:p-8">
      <div className="max-w-[1100px] mx-auto w-full flex flex-col h-full">
        
        {/* Header Section */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-8 mb-8 shrink-0">
          <MotionDiv initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
            <h1 className="text-3xl font-bold text-slate-900 dark:text-white mb-2 tracking-tight">Apply for Hiring Team Access</h1>
            <p className="text-[15px] text-slate-500 dark:text-slate-400 font-medium max-w-xl leading-relaxed">
              One GitHub login powers both candidate and hiring workflows.<br />
              Hiring access is granted after manual admin verification.
            </p>
          </MotionDiv>
          
          {/* Decorative Hero Graphic exactly matching UI */}
          <MotionDiv initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.1 }} className="hidden md:flex relative w-80 h-[120px] shrink-0 items-center justify-center">
            {/* Mock Dashboard Background */}
            <div className="absolute inset-0 bg-white dark:bg-slate-900 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-sm overflow-hidden flex items-start justify-center p-3 opacity-60">
              <div className="w-full h-full bg-slate-50 dark:bg-slate-800 rounded-xl border border-gray-100 dark:border-slate-700 flex p-2 gap-2">
                <div className="w-16 h-full bg-slate-100 dark:bg-slate-700 rounded-lg flex flex-col gap-1.5 p-1.5">
                  <div className="w-full h-2 bg-slate-200 dark:bg-slate-600 rounded-full" />
                  <div className="w-3/4 h-2 bg-slate-200 dark:bg-slate-600 rounded-full" />
                  <div className="w-full h-2 bg-slate-200 dark:bg-slate-600 rounded-full" />
                </div>
                <div className="flex-1 flex flex-col gap-2">
                  <div className="w-full h-4 bg-slate-100 dark:bg-slate-700 rounded-lg" />
                  <div className="w-full flex-1 bg-slate-100 dark:bg-slate-700 rounded-lg" />
                </div>
              </div>
            </div>
            
            {/* Overlay Elements */}
            <div className="relative z-10 flex items-center justify-center">
              <div className="relative">
                {/* Shield shape */}
                <div className="w-16 h-20 bg-blue-600 rounded-2xl flex items-center justify-center shadow-lg shadow-blue-500/30 transform" style={{ clipPath: 'polygon(50% 0%, 100% 15%, 100% 70%, 50% 100%, 0% 70%, 0% 15%)' }}>
                  <Lock className="w-6 h-6 text-white mb-2" strokeWidth={2.5} />
                </div>
                {/* Green Check Badge */}
                <div className="absolute -bottom-2 -right-3 w-8 h-8 bg-emerald-500 rounded-full flex items-center justify-center border-[3px] border-white dark:border-slate-900 shadow-sm z-20">
                  <Check className="w-4 h-4 text-white" strokeWidth={3} />
                </div>
              </div>
            </div>
          </MotionDiv>
        </div>

        {/* Main Content Grid */}
        <div className="grid lg:grid-cols-[1fr_340px] gap-6 items-start flex-1 min-h-0 pb-6">
          
          {/* Verification Form (Left Column) */}
          <MotionDiv initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 shadow-sm rounded-2xl overflow-hidden flex flex-col h-full">
             <div className="p-6 border-b border-gray-100 dark:border-slate-800 flex items-center gap-4 bg-white dark:bg-slate-900 shrink-0">
               <div className="w-12 h-12 rounded-xl bg-blue-50 dark:bg-blue-500/10 border border-blue-100/50 dark:border-blue-500/20 flex items-center justify-center shrink-0">
                  <FileText className="w-5 h-5 text-blue-600 dark:text-blue-500" />
               </div>
               <div>
                  <h2 className="text-base font-bold text-slate-900 dark:text-white">Verification Form</h2>
                  <p className="text-[13px] text-slate-500 dark:text-slate-400 font-medium mt-0.5">Please provide accurate information so we can verify your request.</p>
               </div>
             </div>

             <form action={handleSubmit} className="p-6 md:p-8 space-y-8 flex-1 overflow-y-auto">
               <div className="grid sm:grid-cols-2 gap-x-6 gap-y-6">
                 
                 {/* Company Name */}
                 <div className="space-y-2">
                   <label className="text-sm font-bold text-slate-900 dark:text-slate-200">Company Name</label>
                   <div className="relative">
                     <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                       <Building className="w-4 h-4 text-slate-400" />
                     </div>
                     <input
                       name="companyName"
                       required
                       defaultValue={existing?.companyName ?? ""}
                       placeholder="Acme Labs"
                       className="w-full h-11 pl-10 pr-4 rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-[14px] text-slate-900 dark:text-white focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all font-medium placeholder:text-slate-400 dark:placeholder:text-slate-500 placeholder:font-normal outline-none"
                     />
                   </div>
                 </div>
                 
                 {/* Work Email */}
                 <div className="space-y-2">
                   <label className="text-sm font-bold text-slate-900 dark:text-slate-200">Work Email</label>
                   <div className="relative">
                     <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                       <Mail className="w-4 h-4 text-slate-400" />
                     </div>
                     <input
                       name="workEmail"
                       type="email"
                       required
                       defaultValue={existing?.workEmail ?? session?.user?.email ?? ""}
                       placeholder="you@company.com"
                       className="w-full h-11 pl-10 pr-4 rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-[14px] text-slate-900 dark:text-white focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all font-medium placeholder:text-slate-400 dark:placeholder:text-slate-500 placeholder:font-normal outline-none"
                     />
                   </div>
                 </div>

                 {/* Company Website */}
                 <div className="space-y-2">
                   <label className="text-sm font-bold text-slate-900 dark:text-slate-200">Company Website</label>
                   <div className="relative">
                     <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                       <Globe className="w-4 h-4 text-slate-400" />
                     </div>
                     <input
                       name="companyWebsite"
                       type="url"
                       defaultValue={existing?.companyWebsite ?? ""}
                       placeholder="https://company.com"
                       className="w-full h-11 pl-10 pr-4 rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-[14px] text-slate-900 dark:text-white focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all font-medium placeholder:text-slate-400 dark:placeholder:text-slate-500 placeholder:font-normal outline-none"
                     />
                   </div>
                 </div>

                 {/* Company LinkedIn */}
                 <div className="space-y-2">
                   <label className="text-sm font-bold text-slate-900 dark:text-slate-200">Company LinkedIn</label>
                   <div className="relative">
                     <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                       <Linkedin className="w-4 h-4 text-slate-400" />
                     </div>
                     <input
                       name="linkedinUrl"
                       type="url"
                       defaultValue={existing?.linkedinUrl ?? ""}
                       placeholder="https://linkedin.com/company/..."
                       className="w-full h-11 pl-10 pr-4 rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-[14px] text-slate-900 dark:text-white focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all font-medium placeholder:text-slate-400 dark:placeholder:text-slate-500 placeholder:font-normal outline-none"
                     />
                   </div>
                 </div>
               </div>

               {/* Reason Textarea */}
               <div className="space-y-2">
                 <label className="text-sm font-bold text-slate-900 dark:text-slate-200 block">Why do you need hiring access?</label>
                 <textarea
                   name="reason"
                   required
                   minLength={40}
                   rows={4}
                   defaultValue={existing?.reason ?? ""}
                   placeholder="Share your hiring context, role volume, team details, and why this portal fits your process."
                   className="w-full p-4 rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-[14px] text-slate-900 dark:text-white focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all resize-none font-medium placeholder:text-slate-400 dark:placeholder:text-slate-500 placeholder:font-normal outline-none"
                 />
                 <div className="text-right mt-1">
                    <span className="text-[11px] font-bold text-slate-400 dark:text-slate-500">0 / 1000</span>
                 </div>
               </div>

               {/* Info Banner */}
               <div className="bg-indigo-50/60 dark:bg-indigo-500/10 border border-indigo-100 dark:border-indigo-500/20 rounded-xl p-4 flex items-center gap-3">
                 <Info className="w-5 h-5 text-indigo-500 shrink-0" />
                 <p className="text-[13px] font-medium text-indigo-700 dark:text-indigo-300">
                   By submitting, you confirm that posted jobs will be genuine and candidate data will be handled responsibly.
                 </p>
               </div>

               {/* Form Actions */}
               <div className="flex flex-col xl:flex-row items-center justify-between gap-6 pt-4">
                 <div className="flex flex-col sm:flex-row items-center gap-3 w-full xl:w-auto">
                   <button disabled={submitting} type="submit" className="bg-blue-600 hover:bg-blue-700 text-white h-11 px-6 rounded-xl font-bold shadow-sm whitespace-nowrap flex items-center justify-center gap-2 w-full sm:w-auto transition-colors disabled:opacity-50">
                     <Send className="w-4 h-4" />
                     {existing ? "Update Request" : submitting ? "Submitting..." : "Submit Request"}
                   </button>
                   <Link href="/jobs" className="bg-white dark:bg-slate-800 hover:bg-gray-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-gray-200 dark:border-slate-700 h-11 px-6 rounded-xl font-bold shadow-sm whitespace-nowrap flex items-center justify-center gap-2 w-full sm:w-auto transition-colors">
                     <ArrowLeft className="w-4 h-4" />
                     Back to Jobs
                   </Link>
                 </div>
                 
                 {/* Secure Badge */}
                 <div className="flex items-center gap-3 bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-100 dark:border-emerald-500/20 px-4 py-3 rounded-xl w-full xl:w-auto shrink-0">
                   <ShieldCheck className="w-6 h-6 text-emerald-500 shrink-0" />
                   <div>
                     <p className="text-[12px] font-bold text-emerald-700 dark:text-emerald-400">Secure & Verified</p>
                     <p className="text-[11px] font-semibold text-emerald-600/80 dark:text-emerald-500/80">All requests are reviewed manually to ensure platform trust.</p>
                   </div>
                 </div>
               </div>
             </form>
          </MotionDiv>

          {/* Right Sidebar */}
          <div className="space-y-6 flex flex-col overflow-y-auto pr-2">
            
            {/* What happens next */}
            <MotionDiv initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3 }} className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 shadow-sm rounded-2xl p-6 shrink-0">
              <h3 className="text-[15px] font-bold text-slate-900 dark:text-white mb-6">What happens next?</h3>
              
              <div className="relative">
                {/* Stepper Line */}
                <div className="absolute left-[19px] top-4 bottom-6 w-px bg-gray-200 dark:bg-slate-800" />
                
                <div className="space-y-6">
                  {/* Step 1 */}
                  <div className="relative flex items-start gap-4">
                    <div className="w-10 h-10 rounded-full bg-blue-50 dark:bg-blue-500/10 flex items-center justify-center text-blue-600 dark:text-blue-400 shrink-0 border-[3px] border-white dark:border-slate-900 relative z-10 shadow-sm">
                      <FileText className="w-4 h-4" />
                    </div>
                    <div className="pt-1.5">
                      <h4 className="text-[13px] font-bold text-slate-900 dark:text-white">Request Submitted</h4>
                      <p className="text-[12px] font-medium text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">We receive your request and add it to the queue.</p>
                    </div>
                  </div>

                  {/* Step 2 */}
                  <div className="relative flex items-start gap-4">
                    <div className="w-10 h-10 rounded-full bg-purple-50 dark:bg-purple-500/10 flex items-center justify-center text-purple-600 dark:text-purple-400 shrink-0 border-[3px] border-white dark:border-slate-900 relative z-10 shadow-sm">
                      <ShieldCheck className="w-4 h-4" />
                    </div>
                    <div className="pt-1.5">
                      <h4 className="text-[13px] font-bold text-slate-900 dark:text-white">Manual Review</h4>
                      <p className="text-[12px] font-medium text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">Our team verifies your details and organization.</p>
                    </div>
                  </div>

                  {/* Step 3 */}
                  <div className="relative flex items-start gap-4">
                    <div className="w-10 h-10 rounded-full bg-emerald-50 dark:bg-emerald-500/10 flex items-center justify-center text-emerald-500 dark:text-emerald-400 shrink-0 border-[3px] border-white dark:border-slate-900 relative z-10 shadow-sm">
                      <Check className="w-4 h-4" />
                    </div>
                    <div className="pt-1.5">
                      <h4 className="text-[13px] font-bold text-slate-900 dark:text-white">Access Granted</h4>
                      <p className="text-[12px] font-medium text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">You'll get notified once access is approved.</p>
                    </div>
                  </div>
                </div>
              </div>
            </MotionDiv>
            
            {/* Need Help Card */}
            <MotionDiv initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.4 }} className="bg-[#f4f7fc] dark:bg-slate-800/50 border border-[#e2e8f0] dark:border-slate-700/50 rounded-2xl p-6 shadow-sm shrink-0">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-1.5">Need help?</h3>
              <p className="text-[13px] text-slate-500 dark:text-slate-400 font-medium mb-5 leading-relaxed">
                Have questions or facing issues? We're here to help.
              </p>
              <button className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 h-10 px-4 rounded-xl text-[13px] font-bold shadow-sm hover:bg-gray-50 dark:hover:bg-slate-800 transition-colors flex items-center gap-2">
                Visit Help Center <ExternalLink className="w-3.5 h-3.5" />
              </button>
            </MotionDiv>
          </div>
        </div>

      </div>
    </div>
  );
}
