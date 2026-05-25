"use client";

import { useSession, signOut } from "next-auth/react";
import { useState } from "react";
import { MotionDiv } from "@/components/dashboard/motion-wrapper";
import { User, Bell, Palette, Shield, Download, Trash2, CheckCircle, AlertTriangle, ExternalLink } from "lucide-react";
import { useTheme } from "next-themes";

export default function SettingsPage() {
  const { data: session } = useSession();
  const { theme, setTheme } = useTheme();
  const [activeTab, setActiveTab] = useState("account");

  const tabs = [
    { id: "account", label: "Account Settings", icon: User },
    { id: "notifications", label: "Notifications", icon: Bell },
    { id: "appearance", label: "Appearance", icon: Palette },
    { id: "privacy", label: "Privacy & Security", icon: Shield },
    { id: "export", label: "Export Data", icon: Download },
  ];

  if (!session?.user) return null;

  return (
    <div className="h-screen overflow-hidden w-full">
      <div className="h-full overflow-auto w-full pb-12">
      <MotionDiv initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
        <h1 className="text-3xl font-extrabold tracking-tight text-[var(--text)] mb-2">
          Settings
        </h1>
        <p className="text-[15px] text-[var(--muted-2)] font-medium">
          Manage your account preferences, notifications, and security settings.
        </p>
      </MotionDiv>

      <div className="flex flex-col md:flex-row gap-8 items-start">
        {/* Settings Navigation */}
        <MotionDiv initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 }} className="w-full md:w-64 flex-shrink-0 flex md:flex-col gap-2 overflow-x-auto pb-2 md:pb-0 sticky top-24">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl text-[13px] font-bold transition-all whitespace-nowrap ${
                  active 
                    ? "bg-[var(--surface-2)] text-[var(--text)] shadow-sm border border-[var(--border)]" 
                    : "text-[var(--text-2)] hover:bg-[var(--surface-2)] hover:text-[var(--text)] border border-transparent"
                }`}
              >
                <Icon className={`w-4 h-4 ${active ? "text-blue-500" : "text-[var(--muted)]"}`} />
                {tab.label}
              </button>
            );
          })}
        </MotionDiv>

        {/* Settings Content */}
        <MotionDiv initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="flex-1 min-w-0">
          
          {/* Account Settings */}
          {activeTab === "account" && (
            <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4">
              <div className="panel p-0 overflow-hidden">
                <div className="p-6 border-b border-[var(--border)] bg-[var(--surface-2)]">
                  <h2 className="text-[16px] font-bold text-[var(--text)]">Profile Details</h2>
                  <p className="text-[13px] text-[var(--muted-2)] font-medium mt-1">
                    Your core account information mapped from your login provider.
                  </p>
                </div>
                <div className="p-6 space-y-6">
                  <div className="flex items-center gap-6">
                    <img 
                      src={session.user.image ?? ""} 
                      alt="Avatar" 
                      className="w-16 h-16 rounded-2xl border-2 border-[var(--border)]"
                    />
                    <div>
                      <button className="btn btn-ghost h-9 px-4 text-[12px] font-bold rounded-lg border border-[var(--border)]">
                        Change Avatar
                      </button>
                      <p className="text-[11px] text-[var(--muted)] mt-2">Avatars are synced from GitHub by default.</p>
                    </div>
                  </div>

                  <div className="grid md:grid-cols-2 gap-6">
                    <div>
                      <label className="text-[13px] font-bold text-[var(--text)] block mb-2">Display Name</label>
                      <input 
                        type="text" 
                        defaultValue={session.user.name ?? ""}
                        className="w-full h-11 px-4 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] text-[14px] text-[var(--muted-2)] cursor-not-allowed"
                        disabled
                      />
                    </div>
                    <div>
                      <label className="text-[13px] font-bold text-[var(--text)] block mb-2">Email Address</label>
                      <input 
                        type="email" 
                        defaultValue={session.user.email ?? ""}
                        className="w-full h-11 px-4 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] text-[14px] text-[var(--muted-2)] cursor-not-allowed"
                        disabled
                      />
                    </div>
                  </div>

                  <div className="pt-4 flex justify-end">
                    <button className="btn btn-primary h-10 px-5 rounded-xl text-[13px] font-bold shadow-lg shadow-blue-500/20" disabled>
                      Save Changes
                    </button>
                  </div>
                </div>
              </div>

              <div className="panel p-0 overflow-hidden border-red-500/20">
                <div className="bg-red-500/5 p-6 border-b border-[var(--border)]">
                  <h2 className="text-[16px] font-bold text-red-500 flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4" /> Danger Zone
                  </h2>
                </div>
                <div className="p-6">
                  <p className="text-[13px] text-[var(--text-2)] font-medium mb-4">
                    Once you delete your account, there is no going back. Please be certain.
                  </p>
                  <button className="btn btn-danger h-10 px-5 text-[13px] font-bold rounded-xl shadow-lg shadow-red-500/20">
                    Delete Account
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Appearance */}
          {activeTab === "appearance" && (
            <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4">
              <div className="panel p-0 overflow-hidden">
                <div className="p-6 border-b border-[var(--border)] bg-[var(--surface-2)]">
                  <h2 className="text-[16px] font-bold text-[var(--text)]">Theme Preferences</h2>
                  <p className="text-[13px] text-[var(--muted-2)] font-medium mt-1">
                    Customize how Crew looks on your device.
                  </p>
                </div>
                <div className="p-6">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    {/* Light Mode */}
                    <button 
                      onClick={() => setTheme("light")}
                      className={`p-4 rounded-xl border-2 text-left transition-all ${theme === "light" ? "border-blue-500 bg-blue-500/5" : "border-[var(--border)] hover:border-blue-500/50 bg-[var(--surface)]"}`}
                    >
                      <div className="w-full h-24 bg-white border border-gray-200 rounded-lg mb-3 shadow-sm flex flex-col p-2 gap-2">
                        <div className="h-3 w-1/3 bg-gray-200 rounded-full" />
                        <div className="h-2 w-1/2 bg-gray-100 rounded-full" />
                        <div className="mt-auto h-6 w-full bg-blue-500 rounded-md" />
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-[13px] font-bold text-[var(--text)]">Light</span>
                        {theme === "light" && <CheckCircle className="w-4 h-4 text-blue-500" />}
                      </div>
                    </button>
                    
                    {/* Dark Mode */}
                    <button 
                      onClick={() => setTheme("dark")}
                      className={`p-4 rounded-xl border-2 text-left transition-all ${theme === "dark" ? "border-blue-500 bg-blue-500/5" : "border-[var(--border)] hover:border-blue-500/50 bg-[var(--surface)]"}`}
                    >
                      <div className="w-full h-24 bg-[#0a0a0a] border border-zinc-800 rounded-lg mb-3 shadow-sm flex flex-col p-2 gap-2">
                        <div className="h-3 w-1/3 bg-zinc-800 rounded-full" />
                        <div className="h-2 w-1/2 bg-zinc-900 rounded-full" />
                        <div className="mt-auto h-6 w-full bg-blue-600 rounded-md" />
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-[13px] font-bold text-[var(--text)]">Dark</span>
                        {theme === "dark" && <CheckCircle className="w-4 h-4 text-blue-500" />}
                      </div>
                    </button>
                    
                    {/* System Mode */}
                    <button 
                      onClick={() => setTheme("system")}
                      className={`p-4 rounded-xl border-2 text-left transition-all ${theme === "system" ? "border-blue-500 bg-blue-500/5" : "border-[var(--border)] hover:border-blue-500/50 bg-[var(--surface)]"}`}
                    >
                      <div className="w-full h-24 relative rounded-lg mb-3 shadow-sm flex overflow-hidden border border-[var(--border)]">
                        <div className="w-1/2 h-full bg-white p-2 flex flex-col gap-2">
                          <div className="h-3 w-2/3 bg-gray-200 rounded-full" />
                        </div>
                        <div className="w-1/2 h-full bg-[#0a0a0a] p-2 flex flex-col gap-2">
                          <div className="h-3 w-2/3 bg-zinc-800 rounded-full" />
                        </div>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-[13px] font-bold text-[var(--text)]">System</span>
                        {theme === "system" && <CheckCircle className="w-4 h-4 text-blue-500" />}
                      </div>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Placeholders for other tabs to keep UI consistent */}
          {(activeTab === "notifications" || activeTab === "privacy" || activeTab === "export") && (
            <div className="panel p-12 text-center border-dashed">
              <div className="w-16 h-16 rounded-2xl bg-[var(--surface-2)] flex items-center justify-center mx-auto mb-4 border border-[var(--border)]">
                {activeTab === "notifications" && <Bell className="w-8 h-8 text-[var(--muted)]" />}
                {activeTab === "privacy" && <Shield className="w-8 h-8 text-[var(--muted)]" />}
                {activeTab === "export" && <Download className="w-8 h-8 text-[var(--muted)]" />}
              </div>
              <h2 className="text-[18px] font-bold text-[var(--text)] mb-2 capitalize">{activeTab} Settings</h2>
              <p className="text-[14px] text-[var(--muted-2)] font-medium">
                This section is currently under development. Check back later for updates.
              </p>
            </div>
          )}
          
        </MotionDiv>
      </div>
      </div>
    </div>
  );
}
