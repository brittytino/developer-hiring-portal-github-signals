"use client";
import { motion, HTMLMotionProps } from "framer-motion";
import { ReactNode } from "react";

export function MotionDiv({ children, ...props }: HTMLMotionProps<"div"> & { children?: ReactNode }) {
  return <motion.div {...props}>{children}</motion.div>;
}

export function MotionCard({ children, ...props }: HTMLMotionProps<"div"> & { children?: ReactNode }) {
  return (
    <motion.div
      {...props}
      whileHover={{ y: -2, transition: { duration: 0.2 } }}
      className={`bg-[var(--surface)] border border-[var(--border)] rounded-2xl shadow-sm ${props.className || ""}`}
    >
      {children}
    </motion.div>
  );
}
