"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Save, User, Briefcase, Link as LinkIcon, Loader } from "lucide-react";
import { updateProfileMultiple, updateUserField } from "@/actions/profile-actions";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import CreatableSelect from 'react-select/creatable';

interface FullProfileEditModalProps {
  user: any;
  profile: any;
  onClose: () => void;
  initialTab?: "basic" | "professional" | "links" | "skills";
}

export function FullProfileEditModal({ user, profile, onClose, initialTab = "basic" }: FullProfileEditModalProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<"basic" | "professional" | "links" | "skills">(initialTab);
  const [saving, setSaving] = useState(false);

  // Form State
  const [formData, setFormData] = useState({
    name: user?.name || "",
    bio: profile?.bio || "",
    location: profile?.location || "",
    primaryRole: profile?.primaryRole || "",
    experienceLevel: profile?.experienceLevel || "",
    yearsExperience: profile?.yearsExperience?.toString() || "",
    portfolioUrl: profile?.portfolioUrl || "",
    linkedinUrl: profile?.linkedinUrl || "",
    twitterUrl: profile?.twitterUrl || "",
    githubUsername: profile?.githubUsername || "",
    company: profile?.company || "",
    degree: profile?.degree || "",
    graduationYear: profile?.graduationYear || "",
    availability: profile?.availability || "",
    skills: Array.isArray(profile?.skills) ? profile.skills : [],
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      // 1. Save User Table Data (Name)
      if (formData.name !== user?.name) {
        await updateUserField("name", formData.name);
      }

      // 2. Save Profile Table Data
      const profileData = {
        bio: formData.bio,
        location: formData.location,
        primaryRole: formData.primaryRole,
        experienceLevel: formData.experienceLevel || null,
        yearsExperience: formData.yearsExperience ? parseInt(formData.yearsExperience) : null,
        portfolioUrl: formData.portfolioUrl,
        linkedinUrl: formData.linkedinUrl,
        twitterUrl: formData.twitterUrl,
        githubUsername: formData.githubUsername,
        company: formData.company,
        degree: formData.degree,
        graduationYear: formData.graduationYear,
        availability: formData.availability,
        skills: formData.skills,
      };

      const result = await updateProfileMultiple(profileData);
      
      if (result.success) {
        toast.success("Profile updated successfully");
        router.refresh();
        onClose();
      } else {
        toast.error(result.error || "Failed to update profile");
      }
    } catch (error) {
      toast.error("An error occurred while saving");
    } finally {
      setSaving(false);
    }
  };

  const tabs = [
    { id: "basic", label: "Basic Info", icon: User },
    { id: "professional", label: "Professional", icon: Briefcase },
    { id: "skills", label: "Skills", icon: Loader },
    { id: "links", label: "Social & Links", icon: LinkIcon },
  ] as const;

  const popularSkills = [
    "JavaScript", "TypeScript", "React", "Next.js", "Node.js", "Python", 
    "Go", "Rust", "Java", "C++", "C#", "Ruby", "PHP", "Swift", "Kotlin", 
    "SQL", "PostgreSQL", "MongoDB", "Docker", "Kubernetes", "AWS", "GraphQL", "Tailwind CSS"
  ].map(s => ({ value: s, label: s }));

  const currentSkills = formData.skills.map((s: string) => ({ value: s, label: s }));

  const customStyles = {
    control: (provided: any, state: any) => ({
      ...provided,
      backgroundColor: 'var(--surface-2)',
      borderColor: state.isFocused ? '#6366f1' : 'var(--border)',
      boxShadow: state.isFocused ? '0 0 0 2px rgba(99, 102, 241, 0.2)' : 'none',
      '&:hover': {
        borderColor: state.isFocused ? '#6366f1' : 'var(--border)'
      },
      borderRadius: '0.75rem',
      padding: '0.2rem',
    }),
    menu: (provided: any) => ({
      ...provided,
      backgroundColor: 'var(--surface-2)',
      border: '1px solid var(--border)',
      borderRadius: '0.75rem',
      overflow: 'hidden',
      zIndex: 100,
    }),
    option: (provided: any, state: any) => ({
      ...provided,
      backgroundColor: state.isFocused ? 'var(--surface-3)' : 'transparent',
      color: 'var(--text)',
      cursor: 'pointer',
      '&:hover': {
        backgroundColor: 'var(--surface-3)',
      }
    }),
    multiValue: (provided: any) => ({
      ...provided,
      backgroundColor: '#4f46e5',
      borderRadius: '0.5rem',
    }),
    multiValueLabel: (provided: any) => ({
      ...provided,
      color: 'white',
      fontWeight: 'bold',
      fontSize: '0.85rem',
    }),
    multiValueRemove: (provided: any) => ({
      ...provided,
      color: 'white',
      '&:hover': {
        backgroundColor: '#4338ca',
        color: 'white',
        borderRadius: '0 0.5rem 0.5rem 0',
      }
    }),
    input: (provided: any) => ({
      ...provided,
      color: 'var(--text)',
    }),
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="fixed inset-0 bg-black/40 dark:bg-black/80 z-50 flex items-center justify-center p-4 backdrop-blur-sm"
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          onClick={(e) => e.stopPropagation()}
          className="bg-[var(--surface)] rounded-2xl shadow-2xl max-w-2xl w-full flex flex-col max-h-[90vh] overflow-hidden border border-[var(--border)]"
        >
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b border-[var(--border)] shrink-0">
            <h2 className="text-xl font-bold text-[var(--text)]">Edit Profile</h2>
            <button
              onClick={onClose}
              className="p-2 hover:bg-[var(--surface-2)] rounded-lg transition-colors"
            >
              <X className="w-5 h-5 text-[var(--muted-2)]" />
            </button>
          </div>

          <div className="flex flex-1 min-h-0">
            {/* Sidebar Tabs */}
            <div className="w-48 bg-[var(--surface-2)] /50 border-r border-[var(--border)] p-4 space-y-2 shrink-0 overflow-y-auto">
              {tabs.map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                      isActive 
                        ? "bg-indigo-600 text-white shadow-sm" 
                        : "text-[var(--text-2)] hover:bg-[var(--surface-2)]"
                    }`}
                  >
                    <Icon className="w-4 h-4" /> {tab.label}
                  </button>
                );
              })}
            </div>

            {/* Content Area */}
            <div className="flex-1 p-6 overflow-y-auto">
              
              {activeTab === "basic" && (
                <div className="space-y-5 animate-in fade-in slide-in-from-right-4 duration-300">
                  <div>
                    <label className="block text-sm font-bold text-[var(--text)] text-[var(--muted)] mb-2">Full Name</label>
                    <input type="text" name="name" value={formData.name} onChange={handleChange} className="w-full px-4 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)] focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all" placeholder="John Doe" />
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-[var(--text)] text-[var(--muted)] mb-2">Location</label>
                    <input type="text" name="location" value={formData.location} onChange={handleChange} className="w-full px-4 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)] focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all" placeholder="San Francisco, CA" />
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-[var(--text)] text-[var(--muted)] mb-2">Availability</label>
                    <select name="availability" value={formData.availability} onChange={handleChange} className="w-full px-4 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)] focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all">
                      <option value="">Select availability...</option>
                      <option value="Available for Opportunities">Available for Opportunities</option>
                      <option value="Open to Offers">Open to Offers</option>
                      <option value="Not Looking">Not Looking</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-[var(--text)] text-[var(--muted)] mb-2">Bio / About</label>
                    <textarea name="bio" value={formData.bio} onChange={handleChange} rows={4} className="w-full px-4 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)] focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all resize-none" placeholder="A brief summary about you..."></textarea>
                  </div>
                </div>
              )}

              {activeTab === "professional" && (
                <div className="space-y-5 animate-in fade-in slide-in-from-right-4 duration-300">
                  <div>
                    <label className="block text-sm font-bold text-[var(--text)] text-[var(--muted)] mb-2">Primary Role</label>
                    <input type="text" name="primaryRole" value={formData.primaryRole} onChange={handleChange} className="w-full px-4 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)] focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all" placeholder="Frontend Engineer" />
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-[var(--text)] text-[var(--muted)] mb-2">Experience Level</label>
                    <select name="experienceLevel" value={formData.experienceLevel} onChange={handleChange} className="w-full px-4 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)] focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all">
                      <option value="">Select level...</option>
                      <option value="junior">Junior (0-2 years)</option>
                      <option value="mid">Mid-Level (3-5 years)</option>
                      <option value="senior">Senior (5-8 years)</option>
                      <option value="staff">Staff / Lead (8+ years)</option>
                      <option value="principal">Principal (10+ years)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-[var(--text)] text-[var(--muted)] mb-2">Years of Experience (Numeric)</label>
                    <input type="number" name="yearsExperience" value={formData.yearsExperience} onChange={handleChange} min="0" max="50" className="w-full px-4 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)] focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all" placeholder="e.g. 5" />
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-[var(--text)] text-[var(--muted)] mb-2">Organization (Company / College / Freelance)</label>
                    <input type="text" name="company" value={formData.company} onChange={handleChange} className="w-full px-4 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)] focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all" placeholder="Where do you work/study?" />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-bold text-[var(--text)] text-[var(--muted)] mb-2">Degree (if any)</label>
                      <input type="text" name="degree" value={formData.degree} onChange={handleChange} className="w-full px-4 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)] focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all" placeholder="B.Tech, MS, etc." />
                    </div>
                    <div>
                      <label className="block text-sm font-bold text-[var(--text)] text-[var(--muted)] mb-2">Graduation Year</label>
                      <input type="text" name="graduationYear" value={formData.graduationYear} onChange={handleChange} className="w-full px-4 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)] focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all" placeholder="2024" />
                    </div>
                  </div>
                </div>
              )}

              {activeTab === "skills" && (
                <div className="space-y-5 animate-in fade-in slide-in-from-right-4 duration-300">
                  <div>
                    <label className="block text-sm font-bold text-[var(--text)] text-[var(--muted)] mb-2">Technical Skills & Languages</label>
                    <CreatableSelect
                      isMulti
                      options={popularSkills}
                      value={currentSkills}
                      onChange={(newValue) => {
                        setFormData(prev => ({
                          ...prev,
                          skills: newValue.map((v: any) => v.value)
                        }));
                      }}
                      styles={customStyles}
                      placeholder="Select or type to add skills..."
                      classNamePrefix="react-select"
                    />
                    <p className="text-xs text-[var(--muted-2)] mt-2">Type a skill and press Enter to add a custom skill, or select from the dropdown.</p>
                  </div>
                </div>
              )}

              {activeTab === "links" && (
                <div className="space-y-5 animate-in fade-in slide-in-from-right-4 duration-300">
                  <div>
                    <label className="block text-sm font-bold text-[var(--text)] text-[var(--muted)] mb-2">Portfolio / Website URL</label>
                    <input type="url" name="portfolioUrl" value={formData.portfolioUrl} onChange={handleChange} className="w-full px-4 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)] focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all" placeholder="https://yourwebsite.com" />
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-[var(--text)] text-[var(--muted)] mb-2">LinkedIn URL</label>
                    <input type="url" name="linkedinUrl" value={formData.linkedinUrl} onChange={handleChange} className="w-full px-4 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)] focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all" placeholder="https://linkedin.com/in/username" />
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-[var(--text)] text-[var(--muted)] mb-2">Twitter URL</label>
                    <input type="url" name="twitterUrl" value={formData.twitterUrl} onChange={handleChange} className="w-full px-4 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)] focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all" placeholder="https://twitter.com/username" />
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-[var(--text)] text-[var(--muted)] mb-2">GitHub Username</label>
                    <input type="text" name="githubUsername" value={formData.githubUsername} onChange={handleChange} className="w-full px-4 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)] focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all" placeholder="octocat" />
                    <p className="text-xs text-[var(--muted-2)] mt-2">Note: It's recommended to connect your GitHub directly via the GitHub Sync page.</p>
                  </div>
                </div>
              )}

            </div>
          </div>

          {/* Footer */}
          <div className="p-6 border-t border-[var(--border)] flex justify-end gap-3 shrink-0 bg-[var(--surface-2)] /50">
            <button
              onClick={onClose}
              disabled={saving}
              className="px-5 py-2.5 rounded-xl text-sm font-bold text-[var(--text-2)] hover:bg-[var(--surface-2)] transition-colors disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              onClick={handleSave}
              disabled={saving}
              className="px-5 py-2.5 rounded-xl text-sm font-bold text-white bg-indigo-600 hover:bg-indigo-700 transition-colors flex items-center gap-2 disabled:opacity-50"
            >
              {saving ? <Loader className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              Save Changes
            </button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
