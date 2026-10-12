"use client";

import { useEffect, useState } from "react";
import { 
  Github, 
  Calendar, 
  Briefcase, 
  FileText, 
  CalendarDays, 
  Star, 
  Tag,
  Sun,
  Moon,
  Monitor,
  Eye,
  AtSign,
  Activity,
  PieChart,
  Download,
  Trash2,
  Check
} from "lucide-react";
import { useTheme } from "next-themes";
import { updateProfileMultiple, updateProfileField, updateUserField } from "@/actions/profile-actions";
import { deleteAccount } from "@/actions/update-account";
import { format } from "date-fns";

// A reusable Toggle that calls an onChange handler
const Toggle = ({ checked, onChange }: { checked: boolean, onChange: (val: boolean) => void }) => (
  <div 
    onClick={() => onChange(!checked)}
    className={`w-11 h-6 rounded-full relative cursor-pointer transition-colors shrink-0 ${checked ? 'bg-indigo-600' : 'bg-[var(--border)]'}`}
  >
    <div className={`absolute top-[2px] left-[2px] w-5 h-5 rounded-full bg-[var(--surface)] transition-transform shadow-sm ${checked ? 'translate-x-5' : 'translate-x-0'}`} />
  </div>
);

// Reusable Icon Wrapper
const IconWrapper = ({ children, isRed = false }: { children: React.ReactNode, isRed?: boolean }) => (
  <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${isRed ? 'bg-red-50 text-red-500' : 'bg-indigo-50/50 text-indigo-500 border border-indigo-50/50'}`}>
    {children}
  </div>
);

export function SettingsClient({ session, profile }: { session: any; profile: any }) {
  const { theme: rawTheme, setTheme } = useTheme();
  // Theme is unknown during SSR; only reflect it after mount to avoid a hydration mismatch.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const theme = mounted ? rawTheme : undefined;
  const [activeTab, setActiveTab] = useState("General");

  // Parse existing preferences from DB
  const initialPrefs = typeof profile?.preferences === 'string' 
    ? JSON.parse(profile.preferences) 
    : (profile?.preferences || {});

  // Local state for toggles
  const [prefs, setPrefs] = useState({
    jobAlerts: initialPrefs.jobAlerts ?? true,
    applicationUpdates: initialPrefs.applicationUpdates ?? true,
    interviewUpdates: initialPrefs.interviewUpdates ?? true,
    productUpdates: initialPrefs.productUpdates ?? false,
    marketingEmails: initialPrefs.marketingEmails ?? false,
    
    profileVisibility: initialPrefs.profileVisibility ?? 'Public',
    showEmail: initialPrefs.showEmail ?? true,
    activityStatus: initialPrefs.activityStatus ?? true,
    dataUsage: initialPrefs.dataUsage ?? true,
  });

  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const tabs = ["General"];

  const handlePrefChange = async (key: string, value: any) => {
    const newPrefs = { ...prefs, [key]: value };
    setPrefs(newPrefs);
    
    // Save to backend immediately
    try {
      await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ preferences: newPrefs })
      });
    } catch (err) {
      console.error("Failed to save settings", err);
    }
  };

  const handleThemeChange = (newTheme: string) => {
    setTheme(newTheme);
  };

  return (
    <div className="w-full h-full flex flex-col">
      <div className="w-full h-full flex flex-col pb-12">
        
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2 tracking-tight text-[var(--text)]">Settings</h1>
          <p className="text-[15px] text-[var(--muted-2)]">Manage your account preferences and application settings.</p>
        </div>

        {/* Horizontal Tabs */}
        <div className="flex gap-8 border-b border-[var(--border)] mb-8 overflow-x-auto">
          {tabs.map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`pb-3 text-sm font-semibold whitespace-nowrap transition-colors border-b-2 ${
                activeTab === tab 
                  ? "border-indigo-600 text-indigo-600" 
                  : "border-transparent text-[var(--muted-2)] hover:text-[var(--text)]"
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {activeTab === "General" && (
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_420px] gap-6">
            
            {/* LEFT COLUMN */}
            <div className="space-y-6">
              
              {/* Account Information Card */}
              <div className="bg-[var(--surface)] rounded-2xl border border-[var(--border)] p-6 shadow-sm">
                <div className="flex justify-between items-start mb-8">
                  <div>
                    <h2 className="text-base font-bold text-[var(--text)] mb-1">Account Information</h2>
                    <p className="text-sm text-[var(--muted-2)]">View and manage your basic account details.</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-y-8 gap-x-4">
                  <div>
                    <p className="text-xs font-semibold text-[var(--muted-2)] mb-2">Full Name</p>
                    <p className="text-sm font-semibold text-[var(--text)]">{session?.user?.name || "Not Set"}</p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-[var(--muted-2)] mb-2">Email</p>
                    <p className="text-sm font-semibold text-[var(--text)]">{session?.user?.email || "Not Set"}</p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-[var(--muted-2)] mb-2">GitHub Username</p>
                    <div className="flex items-center gap-2 text-sm font-semibold text-[var(--text)]">
                      <Github className="w-4 h-4" /> {profile?.githubUsername || "Not Connected"}
                    </div>
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-[var(--muted-2)] mb-2">Member Since</p>
                    <div className="flex items-center gap-2 text-sm font-semibold text-[var(--text)]">
                      <Calendar className="w-4 h-4 text-[var(--muted-2)]" /> {session?.user?.createdAt ? format(new Date(session.user.createdAt), "MMMM d, yyyy") : "Unknown"}
                    </div>
                  </div>
                </div>
              </div>

              {/* Email Preferences Card */}
              <div className="bg-[var(--surface)] rounded-2xl border border-[var(--border)] p-6 shadow-sm">
                <h2 className="text-base font-bold text-[var(--text)] mb-1">Email Preferences</h2>
                <p className="text-sm text-[var(--muted-2)] mb-6">Choose what emails you want to receive from Crew.</p>

                <div className="space-y-6">
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-4">
                      <IconWrapper><Briefcase className="w-5 h-5" /></IconWrapper>
                      <div>
                        <p className="text-sm font-bold text-[var(--text)]">Job Alerts</p>
                        <p className="text-xs text-[var(--muted-2)] mt-0.5">Receive emails about new job opportunities.</p>
                      </div>
                    </div>
                    <Toggle checked={prefs.jobAlerts} onChange={(val) => handlePrefChange('jobAlerts', val)} />
                  </div>

                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-4">
                      <IconWrapper><FileText className="w-5 h-5" /></IconWrapper>
                      <div>
                        <p className="text-sm font-bold text-[var(--text)]">Application Updates</p>
                        <p className="text-xs text-[var(--muted-2)] mt-0.5">Get notified about your application status.</p>
                      </div>
                    </div>
                    <Toggle checked={prefs.applicationUpdates} onChange={(val) => handlePrefChange('applicationUpdates', val)} />
                  </div>

                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-4">
                      <IconWrapper><CalendarDays className="w-5 h-5" /></IconWrapper>
                      <div>
                        <p className="text-sm font-bold text-[var(--text)]">Interview Updates</p>
                        <p className="text-xs text-[var(--muted-2)] mt-0.5">Receive interview scheduling and updates.</p>
                      </div>
                    </div>
                    <Toggle checked={prefs.interviewUpdates} onChange={(val) => handlePrefChange('interviewUpdates', val)} />
                  </div>

                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-4">
                      <IconWrapper><Star className="w-5 h-5" /></IconWrapper>
                      <div>
                        <p className="text-sm font-bold text-[var(--text)]">Product Updates</p>
                        <p className="text-xs text-[var(--muted-2)] mt-0.5">Important updates about new features and improvements.</p>
                      </div>
                    </div>
                    <Toggle checked={prefs.productUpdates} onChange={(val) => handlePrefChange('productUpdates', val)} />
                  </div>

                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-4">
                      <IconWrapper><Tag className="w-5 h-5" /></IconWrapper>
                      <div>
                        <p className="text-sm font-bold text-[var(--text)]">Marketing Emails</p>
                        <p className="text-xs text-[var(--muted-2)] mt-0.5">Receive tips, trends and other marketing content.</p>
                      </div>
                    </div>
                    <Toggle checked={prefs.marketingEmails} onChange={(val) => handlePrefChange('marketingEmails', val)} />
                  </div>
                </div>
              </div>

              {/* Appearance Card */}
              <div className="bg-[var(--surface)] rounded-2xl border border-[var(--border)] p-6 shadow-sm">
                <h2 className="text-base font-bold text-[var(--text)] mb-1">Appearance</h2>
                <p className="text-sm text-[var(--muted-2)] mb-6">Customize how Crew looks and feels for you.</p>

                <div className="grid grid-cols-3 gap-4">
                  {/* Light Button */}
                  <button 
                    onClick={() => handleThemeChange('light')}
                    className={`relative flex items-center justify-center gap-2 py-4 rounded-xl border-2 font-semibold text-sm transition-all ${
                      theme === 'light' ? 'border-indigo-500 bg-indigo-50/20 text-indigo-700' : 'border-[var(--border)] hover:border-[var(--border)] text-[var(--text-2)]'
                    }`}
                  >
                    <Sun className="w-4 h-4" /> Light
                    {theme === 'light' && (
                      <div className="absolute -top-1.5 -right-1.5 bg-indigo-500 text-[var(--bg)] p-0.5 rounded-full border-2 border-white">
                        <Check className="w-3 h-3" />
                      </div>
                    )}
                  </button>

                  {/* Dark Button */}
                  <button 
                    onClick={() => handleThemeChange('dark')}
                    className={`relative flex items-center justify-center gap-2 py-4 rounded-xl border-2 font-semibold text-sm transition-all ${
                      theme === 'dark' ? 'border-indigo-500 bg-indigo-50/20 text-indigo-700' : 'border-[var(--border)] hover:border-[var(--border)] text-[var(--text-2)]'
                    }`}
                  >
                    <Moon className="w-4 h-4" /> Dark
                    {theme === 'dark' && (
                      <div className="absolute -top-1.5 -right-1.5 bg-indigo-500 text-[var(--bg)] p-0.5 rounded-full border-2 border-white">
                        <Check className="w-3 h-3" />
                      </div>
                    )}
                  </button>

                  {/* System Button */}
                  <button 
                    onClick={() => handleThemeChange('system')}
                    className={`relative flex items-center justify-center gap-2 py-4 rounded-xl border-2 font-semibold text-sm transition-all ${
                      theme === 'system' ? 'border-indigo-500 bg-indigo-50/20 text-indigo-700' : 'border-[var(--border)] hover:border-[var(--border)] text-[var(--text-2)]'
                    }`}
                  >
                    <Monitor className="w-4 h-4" /> System
                    {theme === 'system' && (
                      <div className="absolute -top-1.5 -right-1.5 bg-indigo-500 text-[var(--bg)] p-0.5 rounded-full border-2 border-white">
                        <Check className="w-3 h-3" />
                      </div>
                    )}
                  </button>
                </div>
              </div>
            </div>

            {/* RIGHT COLUMN */}
            <div className="space-y-6">
              
              {/* Privacy Settings Card */}
              <div className="bg-[var(--surface)] rounded-2xl border border-[var(--border)] p-6 shadow-sm">
                <h2 className="text-base font-bold text-[var(--text)] mb-1">Privacy Settings</h2>
                <p className="text-sm text-[var(--muted-2)] mb-6">Control your visibility and data usage.</p>

                <div className="space-y-6">
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-[var(--surface-2)] border border-[var(--border)] flex items-center justify-center shrink-0">
                        <Eye className="w-4 h-4 text-[var(--muted-2)]" />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-[var(--text)]">Profile Visibility</p>
                        <p className="text-xs text-[var(--muted-2)] mt-0.5">Make your profile visible to companies.</p>
                      </div>
                    </div>
                    <select 
                      value={prefs.profileVisibility}
                      onChange={(e) => handlePrefChange('profileVisibility', e.target.value)}
                      className="px-3 py-1.5 rounded-lg border border-[var(--border)] text-sm font-semibold text-[var(--text-2)] bg-[var(--surface)] outline-none cursor-pointer focus:ring-2 focus:ring-indigo-100 focus:border-indigo-400"
                    >
                      <option value="Public">Public</option>
                      <option value="Private">Private</option>
                    </select>
                  </div>

                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-[var(--surface-2)] border border-[var(--border)] flex items-center justify-center shrink-0">
                        <AtSign className="w-4 h-4 text-[var(--muted-2)]" />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-[var(--text)]">Show Email to Employers</p>
                        <p className="text-xs text-[var(--muted-2)] mt-0.5">Allow verified companies to see your email.</p>
                      </div>
                    </div>
                    <Toggle checked={prefs.showEmail} onChange={(val) => handlePrefChange('showEmail', val)} />
                  </div>

                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-[var(--surface-2)] border border-[var(--border)] flex items-center justify-center shrink-0">
                        <Activity className="w-4 h-4 text-[var(--muted-2)]" />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-[var(--text)]">Activity Status</p>
                        <p className="text-xs text-[var(--muted-2)] mt-0.5">Show when you're active on the platform.</p>
                      </div>
                    </div>
                    <Toggle checked={prefs.activityStatus} onChange={(val) => handlePrefChange('activityStatus', val)} />
                  </div>

                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-[var(--surface-2)] border border-[var(--border)] flex items-center justify-center shrink-0">
                        <PieChart className="w-4 h-4 text-[var(--muted-2)]" />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-[var(--text)]">Data Usage</p>
                        <p className="text-xs text-[var(--muted-2)] mt-0.5">Allow us to improve your experience.</p>
                      </div>
                    </div>
                    <Toggle checked={prefs.dataUsage} onChange={(val) => handlePrefChange('dataUsage', val)} />
                  </div>
                </div>
              </div>

              {/* Data & Export Card */}
              <div className="bg-[var(--surface)] rounded-2xl border border-[var(--border)] p-6 shadow-sm">
                <h2 className="text-base font-bold text-[var(--text)] mb-1">Data & Export</h2>
                <p className="text-sm text-[var(--muted-2)] mb-6">Manage and export your data.</p>

                <div className="space-y-6">
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] flex items-center justify-center shrink-0 text-[var(--text-2)]">
                        <Download className="w-5 h-5" />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-[var(--text)]">Download My Data</p>
                        <p className="text-xs text-[var(--muted-2)] mt-0.5">Export your profile, applications and activity data.</p>
                      </div>
                    </div>
                    <a href="/api/export" download className="px-4 py-1.5 rounded-lg border border-[var(--border)] text-sm font-semibold hover:bg-[var(--surface-2)] transition-colors inline-block text-center">
                      Export
                    </a>
                  </div>

                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] flex items-center justify-center shrink-0 text-[var(--text-2)]">
                        <Download className="w-5 h-5" />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-[var(--text)]">Application Data</p>
                        <p className="text-xs text-[var(--muted-2)] mt-0.5">Download all your application history.</p>
                      </div>
                    </div>
                    <a href="/api/export/applications" download className="px-4 py-1.5 rounded-lg border border-[var(--border)] text-sm font-semibold hover:bg-[var(--surface-2)] transition-colors inline-block text-center">
                      Download
                    </a>
                  </div>
                </div>
              </div>

              {/* Danger Zone Card */}
              <div className="bg-[var(--surface)] rounded-2xl border border-[var(--border)] p-6 shadow-sm">
                <h2 className="text-base font-bold text-red-600 mb-1">Danger Zone</h2>
                <p className="text-sm text-red-500/80 mb-6">Irreversible and permanent actions.</p>

                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <IconWrapper isRed={true}><Trash2 className="w-5 h-5" /></IconWrapper>
                    <div>
                      <p className="text-sm font-bold text-red-600">Delete Account</p>
                      <p className="text-xs text-[var(--muted-2)] mt-0.5">Once you delete your account, there is no going back.</p>
                    </div>
                  </div>
                  <button 
                    onClick={async () => {
                      if (confirm("Are you sure you want to permanently delete your account? This action cannot be undone.")) {
                        setIsDeleting(true);
                        try {
                          const res = await deleteAccount();
                          if (res?.error) {
                            alert(res.error);
                            setIsDeleting(false);
                          }
                        } catch (error) {
                          alert("Failed to delete account. Please try again.");
                          setIsDeleting(false);
                        }
                      }
                    }}
                    disabled={isDeleting}
                    className="px-4 py-2 rounded-lg border border-red-200 text-red-600 text-sm font-semibold hover:bg-red-50 transition-colors whitespace-nowrap disabled:opacity-50"
                  >
                    {isDeleting ? "Deleting..." : "Delete Account"}
                  </button>
                </div>
              </div>

            </div>
          </div>
        )}
      </div>
    </div>
  );
}
