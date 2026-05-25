"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Save, Loader } from "lucide-react";
import { updateProfileField, updateProfileMultiple } from "@/actions/profile-actions";
import { toast } from "sonner";

interface ProfileEditModalProps {
  field: string;
  currentValue: string | number | undefined;
  label: string;
  type?: "text" | "email" | "number" | "textarea" | "select";
  options?: { label: string; value: string }[];
  onClose: () => void;
  onSuccess?: () => void;
}

export function ProfileEditModal({
  field,
  currentValue,
  label,
  type = "text",
  options,
  onClose,
  onSuccess,
}: ProfileEditModalProps) {
  const [value, setValue] = useState(currentValue || "");
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    try {
      const result = await updateProfileField(field, value || null);
      if (result.success) {
        toast.success(result.message);
        onSuccess?.();
        onClose();
      } else {
        toast.error(result.error || "Failed to update");
      }
    } catch (error) {
      toast.error("An error occurred");
    } finally {
      setSaving(false);
    }
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="fixed inset-0 bg-black/40 dark:bg-black/60 z-50 flex items-center justify-center p-4"
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          onClick={(e) => e.stopPropagation()}
          className="bg-[var(--surface)] dark:bg-zinc-900 rounded-2xl shadow-2xl max-w-md w-full p-8 border border-[var(--border)]"
        >
          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-[18px] font-bold text-[var(--text)]">Edit {label}</h2>
            <button
              onClick={onClose}
              className="p-1 hover:bg-[var(--surface-2)] rounded-lg transition-colors"
            >
              <X className="w-5 h-5 text-[var(--text-2)]" />
            </button>
          </div>

          {/* Input */}
          <div className="mb-6">
            <label className="text-[13px] font-bold text-[var(--text)] block mb-3">
              {label}
            </label>
            {type === "textarea" ? (
              <textarea
                value={value}
                onChange={(e) => setValue(e.target.value)}
                rows={4}
                className="w-full p-4 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[14px] text-[var(--text)] focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all resize-none"
                placeholder={`Enter ${label.toLowerCase()}`}
              />
            ) : type === "select" ? (
              <select
                value={value}
                onChange={(e) => setValue(e.target.value)}
                className="w-full h-11 px-4 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[14px] text-[var(--text)] focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all"
              >
                <option value="">Select an option</option>
                {options?.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            ) : (
              <input
                type={type}
                value={value}
                onChange={(e) => setValue(e.target.value)}
                className="w-full h-11 px-4 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[14px] text-[var(--text)] focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all"
                placeholder={`Enter ${label.toLowerCase()}`}
              />
            )}
          </div>

          {/* Actions */}
          <div className="flex items-center gap-3">
            <button
              onClick={onClose}
              disabled={saving}
              className="flex-1 h-11 rounded-xl border border-[var(--border)] bg-[var(--surface)] dark:bg-zinc-800 text-[var(--text)] font-bold text-[13px] hover:bg-[var(--surface-2)] transition-colors disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              onClick={handleSave}
              disabled={saving}
              className="flex-1 h-11 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-[13px] shadow-lg shadow-blue-500/20 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {saving ? (
                <>
                  <Loader className="w-4 h-4 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  Save Changes
                </>
              )}
            </button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
