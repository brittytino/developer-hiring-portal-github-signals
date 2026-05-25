"use client";

import { MotionDiv } from "@/components/dashboard/motion-wrapper";
import { ChevronDown, Search, ExternalLink, MessageCircle, Mail, Globe } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { motion } from "framer-motion";

const FAQs = [
  {
    category: "Getting Started",
    items: [
      {
        question: "How do I create an account?",
        answer:
          "Click 'Sign Up' on the homepage and authenticate with your GitHub account. Your profile will be automatically created.",
      },
      {
        question: "How do I set up my GitHub profile?",
        answer:
          "Go to GitHub Sync in your dashboard, connect your GitHub account, and authorize access. We'll automatically import your repositories and contributions.",
      },
      {
        question: "What information can I add to my profile?",
        answer:
          "You can add your bio, location, skills, experience level, preferred roles, work arrangements, resume, portfolio links, and social media profiles.",
      },
    ],
  },
  {
    category: "Jobs & Applications",
    items: [
      {
        question: "How do I find jobs that match my skills?",
        answer:
          "Use the search and filter on the Jobs page. You can filter by role, location, experience level, and skills. Your profile strength helps recommend relevant positions.",
      },
      {
        question: "How do I save jobs for later?",
        answer:
          "Click the bookmark icon on any job card to save it. Visit Saved Jobs in your dashboard to view and manage your saved roles.",
      },
      {
        question: "What does 'Match Score' mean?",
        answer:
          "The Match Score shows how well your profile aligns with the job requirements, based on your skills, experience, and preferences (0-100%).",
      },
      {
        question: "How long does it take to hear back after applying?",
        answer:
          "Timeline varies by company. Most hiring teams review applications within 1-2 weeks. We'll notify you of any status changes via the notification center.",
      },
    ],
  },
  {
    category: "Profile & Settings",
    items: [
      {
        question: "How do I update my profile?",
        answer:
          "Click 'Edit Profile' on your profile page. All changes are saved immediately to your account.",
      },
      {
        question: "How do I upload my resume?",
        answer:
          "Go to Settings → Account and upload a PDF resume. This will be shared with hiring teams when you apply.",
      },
      {
        question: "Can I edit my GitHub information?",
        answer:
          "GitHub data is synced automatically from your GitHub account. Edit information directly on GitHub and re-sync to update.",
      },
      {
        question: "How do I manage my privacy?",
        answer:
          "Visit Settings → Privacy & Security to control profile visibility, email sharing, and activity status.",
      },
    ],
  },
  {
    category: "Hiring Teams",
    items: [
      {
        question: "How do I get hiring team access?",
        answer:
          "Navigate to Hiring Access in your dashboard and submit a verification request. Our team will review your request within 48 hours.",
      },
      {
        question: "How do I post a job?",
        answer:
          "Once approved as a hiring team member, go to HR Dashboard → Post Job. Fill in job details, requirements, and skills. Your company logo will be automatically sourced.",
      },
      {
        question: "Can I edit a posted job?",
        answer:
          "Yes, you can edit job details, requirements, and skills until a candidate is selected. Status changes are tracked in job audit logs.",
      },
      {
        question: "How do I view candidate profiles?",
        answer:
          "In HR Dashboard → Candidates, you can browse all applicants, view detailed profiles, and track their application status.",
      },
    ],
  },
  {
    category: "Security & Privacy",
    items: [
      {
        question: "Is my GitHub token stored securely?",
        answer:
          "Your GitHub token is encrypted and stored securely in our database. It's only used to sync your public and authorized private repositories.",
      },
      {
        question: "Can I disconnect my GitHub account?",
        answer:
          "Yes, visit Settings → Connected Accounts and click 'Disconnect'. This will revoke our access to your GitHub data.",
      },
      {
        question: "What happens if I delete my account?",
        answer:
          "All your data, including profile, applications, and saved jobs, will be permanently deleted. This action cannot be undone.",
      },
      {
        question: "How is my data protected?",
        answer:
          "We use industry-standard encryption for all sensitive data. Your profile is only visible to verified hiring teams.",
      },
    ],
  },
];

export default function HelpCenterPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [expandedItems, setExpandedItems] = useState<string[]>([]);

  const toggleExpand = (id: string) => {
    setExpandedItems((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  const filteredFAQs = FAQs.map((category) => ({
    ...category,
    items: category.items.filter(
      (item) =>
        item.question.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.answer.toLowerCase().includes(searchQuery.toLowerCase())
    ),
  })).filter((category) => category.items.length > 0);

  const showAllResults = searchQuery === "";

  return (
    <div className="w-full bg-[var(--bg)] min-h-screen">
      {/* Hero Section */}
      <MotionDiv
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative overflow-hidden bg-gradient-to-br from-indigo-50/50 via-purple-50/50 to-pink-50/50 dark:from-indigo-500/5 dark:via-purple-500/5 dark:to-pink-500/5 px-6 py-20 border-b border-[var(--border)]"
      >
        <div className="max-w-5xl mx-auto text-center">
          <h1 className="text-5xl font-black text-[var(--text)] mb-4">
            How can we help?
          </h1>
          <p className="text-xl text-[var(--text-2)] font-medium mb-10">
            Find answers to common questions about Crew, your profile, and hiring.
          </p>

          {/* Search Bar */}
          <div className="relative max-w-2xl mx-auto">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[var(--muted)]" />
            <input
              type="text"
              placeholder="Search help articles..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full h-14 pl-12 pr-6 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[15px] text-[var(--text)] placeholder-[var(--muted)] focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all shadow-sm"
            />
          </div>
        </div>
      </MotionDiv>

      {/* FAQs Section */}
      <div className="max-w-5xl mx-auto px-6 py-16">
        {filteredFAQs.length === 0 ? (
          <div className="text-center py-16">
            <Search className="w-16 h-16 text-[var(--muted)] mx-auto mb-4 opacity-50" />
            <h2 className="text-2xl font-bold text-[var(--text)] mb-2">
              No results found
            </h2>
            <p className="text-[var(--muted-2)]">
              Try searching with different keywords
            </p>
          </div>
        ) : (
          <div className="space-y-12">
            {filteredFAQs.map((category) => (
              <MotionDiv
                key={category.category}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-4"
              >
                <h2 className="text-2xl font-bold text-[var(--text)]">
                  {category.category}
                </h2>

                <div className="space-y-3">
                  {category.items.map((item, idx) => {
                    const itemId = `${category.category}-${idx}`;
                    const isExpanded = expandedItems.includes(itemId);

                    return (
                      <motion.div
                        key={itemId}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: idx * 0.1 }}
                        className="border border-[var(--border)] rounded-xl overflow-hidden hover:border-blue-500/30 transition-colors"
                      >
                        <button
                          onClick={() => toggleExpand(itemId)}
                          className="w-full p-6 text-left bg-[var(--surface)] hover:bg-[var(--surface-2)] transition-colors flex items-center justify-between gap-4"
                        >
                          <h3 className="text-[15px] font-bold text-[var(--text)]">
                            {item.question}
                          </h3>
                          <motion.div
                            animate={{ rotate: isExpanded ? 180 : 0 }}
                            transition={{ duration: 0.2 }}
                            className="flex-shrink-0"
                          >
                            <ChevronDown className="w-5 h-5 text-[var(--muted)]" />
                          </motion.div>
                        </button>

                        {isExpanded && (
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: "auto" }}
                            exit={{ opacity: 0, height: 0 }}
                            className="px-6 py-4 border-t border-[var(--border)] bg-[var(--surface-2)]"
                          >
                            <p className="text-[14px] text-[var(--text-2)] leading-relaxed">
                              {item.answer}
                            </p>
                          </motion.div>
                        )}
                      </motion.div>
                    );
                  })}
                </div>
              </MotionDiv>
            ))}
          </div>
        )}
      </div>

      {/* Contact Section */}
      <MotionDiv
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="bg-[var(--surface)] border-t border-[var(--border)] px-6 py-16"
      >
        <div className="max-w-5xl mx-auto">
          <h2 className="text-3xl font-bold text-[var(--text)] text-center mb-12">
            Still need help?
          </h2>

          <div className="grid md:grid-cols-3 gap-8">
            {/* Email Support */}
            <MotionDiv
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="bg-[var(--surface-2)] border border-[var(--border)] rounded-2xl p-8 text-center shadow-sm"
            >
              <div className="w-14 h-14 rounded-full bg-blue-500/10 flex items-center justify-center mx-auto mb-6">
                <Mail className="w-7 h-7 text-blue-500" />
              </div>
              <h3 className="text-lg font-bold text-[var(--text)] mb-2">
                Email Support
              </h3>
              <p className="text-[var(--muted-2)] text-sm mb-4">
                Reach out to our support team for detailed assistance
              </p>
              <a
                href="mailto:support@crew.tinobritty.me"
                className="inline-flex items-center gap-2 text-blue-500 font-bold text-sm hover:text-blue-600 transition-colors"
              >
                support@crew.tinobritty.me <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </MotionDiv>

            {/* Live Chat */}
            <MotionDiv
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
              className="bg-[var(--surface-2)] border border-[var(--border)] rounded-2xl p-8 text-center shadow-sm"
            >
              <div className="w-14 h-14 rounded-full bg-purple-500/10 flex items-center justify-center mx-auto mb-6">
                <MessageCircle className="w-7 h-7 text-purple-500" />
              </div>
              <h3 className="text-lg font-bold text-[var(--text)] mb-2">
                Live Chat
              </h3>
              <p className="text-[var(--muted-2)] text-sm mb-4">
                Chat with us in real-time during business hours
              </p>
              <button className="inline-flex items-center gap-2 text-purple-500 font-bold text-sm hover:text-purple-600 transition-colors">
                Start Chat <ExternalLink className="w-3.5 h-3.5" />
              </button>
            </MotionDiv>

            {/* Status Page */}
            <MotionDiv
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 }}
              className="bg-[var(--surface-2)] border border-[var(--border)] rounded-2xl p-8 text-center shadow-sm"
            >
              <div className="w-14 h-14 rounded-full bg-green-500/10 flex items-center justify-center mx-auto mb-6">
                <Globe className="w-7 h-7 text-green-500" />
              </div>
              <h3 className="text-lg font-bold text-[var(--text)] mb-2">
                Status Page
              </h3>
              <p className="text-[var(--muted-2)] text-sm mb-4">
                Check the status of all Crew services
              </p>
              <a
                href="https://status.crew.tinobritty.me"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-green-500 font-bold text-sm hover:text-green-600 transition-colors"
              >
                status.crew.tinobritty.me <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </MotionDiv>
          </div>
        </div>
      </MotionDiv>

      {/* Footer Links */}
      <div className="bg-[var(--bg)] px-6 py-12 border-t border-[var(--border)]">
        <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-center gap-6 text-center md:text-left">
          <Link
            href="/privacy"
            className="text-[13px] font-medium text-[var(--muted-2)] hover:text-blue-500 transition-colors"
          >
            Privacy Policy
          </Link>
          <span className="text-[var(--border)] hidden md:inline">•</span>
          <Link
            href="/terms"
            className="text-[13px] font-medium text-[var(--muted-2)] hover:text-blue-500 transition-colors"
          >
            Terms of Service
          </Link>
          <span className="text-[var(--border)] hidden md:inline">•</span>
          <Link
            href="/"
            className="text-[13px] font-medium text-[var(--muted-2)] hover:text-blue-500 transition-colors"
          >
            Home
          </Link>
        </div>
      </div>
    </div>
  );
}
