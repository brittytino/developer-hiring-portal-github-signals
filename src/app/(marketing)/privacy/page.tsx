import type { Metadata } from "next";
import { ShieldCheck, Mail, Lock, Database, Eye } from "lucide-react";

export const metadata: Metadata = {
  title: "Privacy Policy — Crew",
  description: "Privacy Policy for Crew. Learn how we collect, use, and protect your data.",
};

export default function PrivacyPage() {
  return (
    <div className="w-full min-h-full bg-[var(--bg)] text-[var(--text)] py-16 px-6 sm:px-12 relative overflow-hidden">
      {/* Background Glow */}
      <div className="absolute top-[-10%] right-[-5%] w-[50%] h-[50%] bg-blue-500/20 blur-[120px] rounded-full pointer-events-none z-0" />
      
      <div className="max-w-4xl mx-auto relative z-10 space-y-16">
        {/* Header */}
        <div className="space-y-6 text-center sm:text-left">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-blue-500/10 text-blue-600 dark:text-blue-400 text-xs font-bold tracking-widest uppercase border border-blue-500/20">
            <ShieldCheck className="w-4 h-4" />
            Privacy First
          </div>
          <h1 className="text-4xl sm:text-5xl md:text-6xl font-bold tracking-tight text-[var(--text)] font-sans">
            Privacy Policy
          </h1>
          <p className="text-[var(--muted)] text-base sm:text-lg max-w-2xl">
            Last updated: May 24, 2026. <br className="hidden sm:block" />
            We believe in transparency. Here's a detailed overview of how we handle your data, protect your privacy, and ensure a secure experience on Crew.
          </p>
        </div>

        {/* Content */}
        <div className="space-y-12">
          {/* Section 1 */}
          <section className="bg-[var(--surface)] border border-[var(--border)] rounded-2xl p-6 sm:p-10 shadow-lg shadow-black/5">
            <div className="flex items-center gap-4 mb-6">
              <div className="w-12 h-12 rounded-xl bg-blue-500/10 flex items-center justify-center text-blue-500">
                <Database className="w-6 h-6" />
              </div>
              <h2 className="text-2xl font-bold text-[var(--text)]">1. Information We Collect</h2>
            </div>
            <div className="space-y-4 text-[var(--muted)] leading-relaxed">
              <p>When you use Crew, we collect the following types of information to provide and improve our services:</p>
              <ul className="list-disc pl-5 space-y-2 text-[var(--text)]">
                <li><strong className="text-blue-500 dark:text-blue-400">GitHub Profile Data:</strong> Including your public repositories, language statistics, and contribution graphs.</li>
                <li><strong className="text-blue-500 dark:text-blue-400">Account Information:</strong> Your email address and basic profile details associated with your GitHub account.</li>
                <li><strong className="text-blue-500 dark:text-blue-400">Usage Data:</strong> Information about how you interact with our platform, such as profile views and application status.</li>
              </ul>
            </div>
          </section>

          {/* Section 2 */}
          <section className="bg-[var(--surface)] border border-[var(--border)] rounded-2xl p-6 sm:p-10 shadow-lg shadow-black/5">
            <div className="flex items-center gap-4 mb-6">
              <div className="w-12 h-12 rounded-xl bg-purple-500/10 flex items-center justify-center text-purple-500">
                <Eye className="w-6 h-6" />
              </div>
              <h2 className="text-2xl font-bold text-[var(--text)]">2. How We Use Your Information</h2>
            </div>
            <div className="space-y-4 text-[var(--muted)] leading-relaxed">
              <p>We use the collected information for the following purposes:</p>
              <ul className="list-disc pl-5 space-y-2">
                <li>To create and maintain your Crew profile.</li>
                <li>To connect you with verified hiring teams based on your code and skills.</li>
                <li>To communicate with you regarding platform updates, opportunities, and support.</li>
                <li>To ensure the security and integrity of our platform.</li>
              </ul>
            </div>
          </section>

          {/* Section 3 */}
          <section className="bg-[var(--surface)] border border-[var(--border)] rounded-2xl p-6 sm:p-10 shadow-lg shadow-black/5">
            <div className="flex items-center gap-4 mb-6">
              <div className="w-12 h-12 rounded-xl bg-emerald-500/10 flex items-center justify-center text-emerald-500">
                <Lock className="w-6 h-6" />
              </div>
              <h2 className="text-2xl font-bold text-[var(--text)]">3. Data Protection & Security</h2>
            </div>
            <div className="space-y-4 text-[var(--muted)] leading-relaxed">
              <p>
                We implement industry-standard security measures to protect your personal information from unauthorized access, disclosure, or destruction. We only share your profile data with verified hiring teams that you explicitly interact with or apply to.
              </p>
            </div>
          </section>

          {/* Section 4 */}
          <section className="bg-[var(--surface)] border border-[var(--border)] rounded-2xl p-6 sm:p-10 shadow-lg shadow-black/5">
            <div className="flex items-center gap-4 mb-6">
              <div className="w-12 h-12 rounded-xl bg-orange-500/10 flex items-center justify-center text-orange-500">
                <Mail className="w-6 h-6" />
              </div>
              <h2 className="text-2xl font-bold text-[var(--text)]">4. Contact Us</h2>
            </div>
            <div className="space-y-4 text-[var(--muted)] leading-relaxed">
              <p>
                If you have any questions or concerns about this Privacy Policy or our data practices, please reach out to our privacy team.
              </p>
              <p className="font-medium text-[var(--text)]">
                Email: <a href="mailto:privacy@crew.tinobritty.in" className="text-blue-500 hover:underline">privacy@crew.tinobritty.in</a>
              </p>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
