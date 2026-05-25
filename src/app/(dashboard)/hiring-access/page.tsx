"use client";

import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { MotionDiv } from "@/components/dashboard/motion-wrapper";
import { Lock, Check, FileText, Send, ArrowLeft, ExternalLink, ShieldCheck, Mail, Building, Globe, Linkedin, Info } from "lucide-react";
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
    return <div className="p-8 flex items-center justify-center min-h-[50vh]">Loading...</div>;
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

  // Fixed full-screen premium layout inside dashboard (preserves sidebar)
  return (
    <div className="h-screen w-full max-w-[1200px] mx-auto p-6 md:p-8 overflow-hidden flex items-center justify-center">
      {/* Header Section */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-8">
        <MotionDiv initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
          <h1 className="text-[28px] font-bold text-[var(--text)] mb-2 tracking-tight">Apply for Hiring Team Access</h1>
          <p className="text-[15px] text-[var(--muted-2)] font-medium max-w-xl leading-relaxed">
            One GitHub login powers both candidate and hiring workflows.<br />
            Hiring access is granted after manual admin verification.
          </p>
        </MotionDiv>
        
        <MotionDiv initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.1 }} className="relative bg-white dark:bg-zinc-900/50 border border-[var(--border)] rounded-2xl p-6 overflow-hidden flex items-center justify-center w-full md:w-80 h-32 shrink-0 shadow-sm">
          <div className="absolute inset-0 opacity-30 dark:opacity-10 pointer-events-none" style={{ backgroundImage: 'radial-gradient(circle at 2px 2px, var(--border) 1px, transparent 0)', backgroundSize: '24px 24px' }} />
          <div className="relative z-10 w-16 h-16 bg-blue-600 rounded-[1.25rem] flex items-center justify-center shadow-xl shadow-blue-500/20">
            <Lock className="w-7 h-7 text-white" />
          </div>
          <div className="absolute left-[calc(50%+1rem)] top-[calc(50%+0.5rem)] w-7 h-7 bg-green-500 rounded-full flex items-center justify-center border-4 border-white dark:border-zinc-900 shadow-lg z-20">
            <Check className="w-3.5 h-3.5 text-white" strokeWidth={3} />
          </div>
        </MotionDiv>
      </div>

      {/* Main Content Grid (fixed height to avoid page scroll) */}
      <div className="grid lg:grid-cols-[1fr_320px] gap-8 items-start h-[720px] w-full">
        {/* Verification Form */}
        <MotionDiv initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="panel p-0 overflow-hidden bg-white dark:bg-zinc-900/50 border border-[var(--border)] shadow-sm rounded-[1.5rem] h-full">
           <div className="p-6 border-b border-[var(--border)] flex items-center gap-4">
             <div className="w-12 h-12 rounded-2xl bg-blue-50 dark:bg-blue-500/10 flex items-center justify-center shrink-0">
                <FileText className="w-6 h-6 text-blue-600 dark:text-blue-500" />
             </div>
             <div>
                <h2 className="text-[17px] font-bold text-[var(--text)]">Verification Form</h2>
                <p className="text-[13.5px] text-[var(--muted-2)] font-medium mt-0.5">Please provide accurate information so we can verify your request.</p>
             </div>
           </div>

           <form action={handleSubmit} className="p-8 space-y-8">
             <div className="grid sm:grid-cols-2 gap-x-6 gap-y-8">
               <div className="space-y-2.5">
                 <label className="text-[13.5px] font-bold text-[var(--text)]">Company Name</label>
                 <div className="relative">
                   <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                     <Building className="w-4 h-4 text-[var(--muted)]" />
                   </div>
                   <input
                     name="companyName"
                     required
                     defaultValue={existing?.companyName ?? ""}
                     placeholder="Acme Labs"
                     className="w-full h-12 pl-10 pr-4 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[14px] text-[var(--text)] focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all font-medium placeholder:text-[var(--muted)] placeholder:font-normal"
                   />
                 </div>
               </div>
               
               <div className="space-y-2.5">
                 <label className="text-[13.5px] font-bold text-[var(--text)]">Work Email</label>
                 <div className="relative">
                   <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                     <Mail className="w-4 h-4 text-[var(--muted)]" />
                   </div>
                   <input
                     name="workEmail"
                     type="email"
                     required
                     defaultValue={existing?.workEmail ?? session?.user?.email ?? ""}
                     placeholder="you@company.com"
                     className="w-full h-12 pl-10 pr-4 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[14px] text-[var(--text)] focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all font-medium placeholder:text-[var(--muted)] placeholder:font-normal"
                   />
                 </div>
               </div>

               <div className="space-y-2.5">
                 <label className="text-[13.5px] font-bold text-[var(--text)]">Company Website</label>
                 <div className="relative">
                   <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                     <Globe className="w-4 h-4 text-[var(--muted)]" />
                   </div>
                   <input
                     name="companyWebsite"
                     type="url"
                     defaultValue={existing?.companyWebsite ?? ""}
                     placeholder="https://company.com"
                     className="w-full h-12 pl-10 pr-4 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[14px] text-[var(--text)] focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all font-medium placeholder:text-[var(--muted)] placeholder:font-normal"
                   />
                 </div>
               </div>

               <div className="space-y-2.5">
                 <label className="text-[13.5px] font-bold text-[var(--text)]">Company LinkedIn</label>
                 <div className="relative">
                   <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                     <Linkedin className="w-4 h-4 text-[var(--muted)]" />
                   </div>
                   <input
                     name="linkedinUrl"
                     type="url"
                     defaultValue={existing?.linkedinUrl ?? ""}
                     placeholder="https://linkedin.com/company/..."
                     className="w-full h-12 pl-10 pr-4 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[14px] text-[var(--text)] focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all font-medium placeholder:text-[var(--muted)] placeholder:font-normal"
                   />
                 </div>
               </div>
             </div>

             <div className="space-y-2.5">
               <label className="text-[13.5px] font-bold text-[var(--text)] block">Why do you need hiring access?</label>
               <textarea
                 name="reason"
                 required
                 minLength={40}
                 rows={4}
                 defaultValue={existing?.reason ?? ""}
                 placeholder="Share your hiring context, role volume, team details, and why this portal fits your process."
                 className="w-full p-4 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[14px] text-[var(--text)] focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all resize-none font-medium placeholder:text-[var(--muted)] placeholder:font-normal"
               />
               <div className="text-right">
                  <span className="text-[11px] font-bold text-[var(--muted-2)] uppercase tracking-wider">0 / 1000</span>
               </div>
             </div>

             <div className="bg-blue-50/50 dark:bg-blue-500/5 border border-blue-100 dark:border-blue-500/10 rounded-xl p-4 flex items-start gap-3">
               <Info className="w-5 h-5 text-blue-500 shrink-0 mt-0.5" />
               <p className="text-[13px] font-medium text-blue-900 dark:text-blue-200/70 leading-relaxed">
                 By submitting, you confirm that posted jobs will be genuine and candidate data will be handled responsibly.
               </p>
             </div>

             <div className="flex flex-col sm:flex-row items-center justify-between gap-6 pt-2">
               <div className="flex items-center gap-3 w-full sm:w-auto">
                 <button disabled={submitting} type="submit" className="btn bg-blue-600 hover:bg-blue-700 text-white h-12 px-6 rounded-xl font-bold shadow-lg shadow-blue-500/20 whitespace-nowrap flex items-center gap-2 flex-1 sm:flex-none justify-center">
                   <Send className="w-4 h-4" />
                   {existing ? "Update Request" : submitting ? "Submitting..." : "Submit Request"}
                 </button>
                 <Link href="/jobs" className="btn bg-white hover:bg-zinc-50 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-[var(--text)] border border-[var(--border)] h-12 px-6 rounded-xl font-bold shadow-sm whitespace-nowrap flex items-center gap-2 flex-1 sm:flex-none justify-center">
                   <ArrowLeft className="w-4 h-4" />
                   Back to Jobs
                 </Link>
               </div>
               
               <div className="flex items-center gap-3 bg-green-50 dark:bg-green-500/10 border border-green-100 dark:border-green-500/20 px-4 py-3 rounded-xl w-full sm:w-auto shrink-0">
                 <ShieldCheck className="w-6 h-6 text-green-600 dark:text-green-500 shrink-0" />
                 <div>
                   <p className="text-[12px] font-bold text-green-800 dark:text-green-400">Secure & Verified</p>
                   <p className="text-[11px] font-medium text-green-700/70 dark:text-green-500/70">All requests are reviewed manually</p>
                 </div>
               </div>
             </div>
           </form>
        </MotionDiv>

        {/* Right Sidebar */}
        <div className="space-y-6">
          <MotionDiv initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3 }} className="panel p-6 bg-white dark:bg-zinc-900/50 border border-[var(--border)] shadow-sm rounded-[1.5rem]">
            <h3 className="text-[15px] font-bold text-[var(--text)] mb-6">What happens next?</h3>
            
            <div className="space-y-6 relative before:absolute before:inset-0 before:left-[19px] before:w-px before:h-[calc(100%-40px)] before:bg-[var(--border)]">
              
              <div className="relative flex items-start gap-4">
                <div className="w-10 h-10 rounded-full bg-blue-50 dark:bg-blue-500/10 flex items-center justify-center text-blue-600 shrink-0 relative z-10">
                  <FileText className="w-4 h-4" />
                </div>
                <div className="pt-1">
                  <h4 className="text-[13.5px] font-bold text-[var(--text)]">Request Submitted</h4>
                  <p className="text-[12.5px] font-medium text-[var(--muted-2)] mt-1 leading-relaxed">We receive your request and add it to the queue.</p>
                </div>
              </div>

              <div className="relative flex items-start gap-4">
                <div className="w-10 h-10 rounded-full bg-purple-50 dark:bg-purple-500/10 flex items-center justify-center text-purple-600 shrink-0 relative z-10">
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <div className="pt-1">
                  <h4 className="text-[13.5px] font-bold text-[var(--text)]">Manual Review</h4>
                  <p className="text-[12.5px] font-medium text-[var(--muted-2)] mt-1 leading-relaxed">Our team verifies your details and organization.</p>
                </div>
              </div>

              <div className="relative flex items-start gap-4">
                <div className="w-10 h-10 rounded-full bg-green-50 dark:bg-green-500/10 flex items-center justify-center text-green-600 shrink-0 relative z-10">
                  <Check className="w-4 h-4" />
                </div>
                <div className="pt-1">
                  <h4 className="text-[13.5px] font-bold text-[var(--text)]">Access Granted</h4>
                  <p className="text-[12.5px] font-medium text-[var(--muted-2)] mt-1 leading-relaxed">You'll get notified once access is approved.</p>
                </div>
              </div>

            </div>
          </MotionDiv>
          
          <MotionDiv initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.4 }} className="panel p-6 bg-[#f4f7fc] dark:bg-blue-900/10 border border-transparent dark:border-blue-500/10 shadow-none rounded-[1.5rem]">
            <h3 className="text-[14.5px] font-bold text-[var(--text)] mb-2">Need help?</h3>
            <p className="text-[13px] text-[var(--muted-2)] font-medium mb-5 leading-relaxed">Have questions or facing issues? We're here to help.</p>
            <button className="bg-white dark:bg-zinc-800 border border-[var(--border)] h-10 px-4 rounded-xl text-[13px] font-bold shadow-sm hover:bg-zinc-50 dark:hover:bg-zinc-700 transition-colors flex items-center gap-2">
              Visit Help Center <ExternalLink className="w-3.5 h-3.5" />
            </button>
          </MotionDiv>
        </div>
      </div>
    </div>
  );
}
