import type { Metadata } from "next";
import { Scale, FileText, AlertCircle, CheckCircle2 } from "lucide-react";

export const metadata: Metadata = {
  title: "Terms of Service — Crew",
  description: "Terms of Service for Crew. Read our rules and guidelines for using the platform.",
};

export default function TermsPage() {
  return (
    <div className="w-full min-h-full bg-[var(--bg)] text-[var(--text)] py-16 px-6 sm:px-12 relative overflow-hidden">
      {/* Background Glow */}
      <div className="absolute top-[-10%] left-[-5%] w-[50%] h-[50%] bg-purple-500/20 blur-[120px] rounded-full pointer-events-none z-0" />
      
      <div className="max-w-4xl mx-auto relative z-10 space-y-16">
        {/* Header */}
        <div className="space-y-6 text-center sm:text-left">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-purple-500/10 text-purple-600 dark:text-purple-400 text-xs font-bold tracking-widest uppercase border border-purple-500/20">
            <Scale className="w-4 h-4" />
            Legal Terms
          </div>
          <h1 className="text-4xl sm:text-5xl md:text-6xl font-bold tracking-tight text-[var(--text)] font-sans">
            Terms of Service
          </h1>
          <p className="text-[var(--muted)] text-base sm:text-lg max-w-2xl">
            Last updated: May 24, 2026. <br className="hidden sm:block" />
            By accessing or using Crew, you agree to be bound by these Terms of Service. Please read them carefully before using our platform.
          </p>
        </div>

        {/* Content */}
        <div className="space-y-12">
          {/* Section 1 */}
          <section className="bg-[var(--surface)] border border-[var(--border)] rounded-2xl p-6 sm:p-10 shadow-lg shadow-black/5">
            <div className="flex items-center gap-4 mb-6">
              <div className="w-12 h-12 rounded-xl bg-purple-500/10 flex items-center justify-center text-purple-500">
                <FileText className="w-6 h-6" />
              </div>
              <h2 className="text-2xl font-bold text-[var(--text)]">1. Acceptance of Terms</h2>
            </div>
            <div className="space-y-4 text-[var(--muted)] leading-relaxed">
              <p>
                By registering for an account or using the Crew platform, you acknowledge that you have read, understood, and agree to be bound by these Terms. If you do not agree, you may not access or use the service.
              </p>
            </div>
          </section>

          {/* Section 2 */}
          <section className="bg-[var(--surface)] border border-[var(--border)] rounded-2xl p-6 sm:p-10 shadow-lg shadow-black/5">
            <div className="flex items-center gap-4 mb-6">
              <div className="w-12 h-12 rounded-xl bg-blue-500/10 flex items-center justify-center text-blue-500">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <h2 className="text-2xl font-bold text-[var(--text)]">2. User Responsibilities</h2>
            </div>
            <div className="space-y-4 text-[var(--muted)] leading-relaxed">
              <p>As a user of Crew, you agree to the following:</p>
              <ul className="list-disc pl-5 space-y-2 text-[var(--text)]">
                <li>You will provide accurate, current, and complete information during registration.</li>
                <li>You are responsible for maintaining the confidentiality of your account credentials.</li>
                <li>You will not use the platform for any illegal or unauthorized purpose.</li>
                <li>You will not scrape, harvest, or inappropriately collect data from our platform.</li>
              </ul>
            </div>
          </section>

          {/* Section 3 */}
          <section className="bg-[var(--surface)] border border-[var(--border)] rounded-2xl p-6 sm:p-10 shadow-lg shadow-black/5">
            <div className="flex items-center gap-4 mb-6">
              <div className="w-12 h-12 rounded-xl bg-orange-500/10 flex items-center justify-center text-orange-500">
                <AlertCircle className="w-6 h-6" />
              </div>
              <h2 className="text-2xl font-bold text-[var(--text)]">3. Platform Usage for Hiring</h2>
            </div>
            <div className="space-y-4 text-[var(--muted)] leading-relaxed">
              <p>
                <strong className="text-blue-500 dark:text-blue-400">For Candidates:</strong> Crew provides a platform to showcase your GitHub profile and connect with employers. We do not guarantee employment or specific outcomes from using our service.
              </p>
              <p>
                <strong className="text-blue-500 dark:text-blue-400">For Employers:</strong> Hiring teams must undergo verification. Information obtained through Crew must only be used for recruitment purposes and handled in accordance with applicable data protection laws.
              </p>
            </div>
          </section>

          {/* Section 4 */}
          <section className="bg-[var(--surface)] border border-[var(--border)] rounded-2xl p-6 sm:p-10 shadow-lg shadow-black/5">
            <div className="flex items-center gap-4 mb-6">
              <div className="w-12 h-12 rounded-xl bg-red-500/10 flex items-center justify-center text-red-500">
                <Scale className="w-6 h-6" />
              </div>
              <h2 className="text-2xl font-bold text-[var(--text)]">4. Limitation of Liability</h2>
            </div>
            <div className="space-y-4 text-[var(--muted)] leading-relaxed">
              <p>
                Crew and its affiliates shall not be liable for any indirect, incidental, special, consequential, or punitive damages resulting from your use of or inability to use the platform. The service is provided on an &quot;as is&quot; and &quot;as available&quot; basis.
              </p>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
