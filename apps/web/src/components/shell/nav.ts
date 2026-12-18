import { Award, BookOpen, ListChecks, NotebookPen, Settings, Shield } from "lucide-react";
import type { LucideIcon } from "lucide-react";

export interface NavItem {
  href: string;
  label: string;
  /** One line saying what the section is for; shown under the label in the sidebar and the mobile menu. */
  hint: string;
  icon: LucideIcon;
  minRole?: "editor" | "admin";
  /** Shown in the mobile bottom bar (max 4). */
  primary?: boolean;
}

/**
 * Only features that work are listed. Planned sections (Mock Exams, Flashcards, Labs, Notes,
 * Notifications) are added here as they ship — see ROADMAP.md.
 */
export const NAV: NavItem[] = [
  { href: "/dashboard", label: "Today", hint: "Your next step and progress", icon: NotebookPen, primary: true },
  { href: "/learn", label: "Study", hint: "Objectives and study material", icon: BookOpen, primary: true },
  { href: "/practice", label: "Practice", hint: "Questions with explanations", icon: ListChecks, primary: true },
  { href: "/certifications", label: "Certifications", hint: "Exams you're preparing for", icon: Award },
  { href: "/settings", label: "Settings", hint: "Profile, schedule and theme", icon: Settings, primary: true },
  { href: "/admin", label: "Admin", hint: "Users, invites and packs", icon: Shield, minRole: "admin" },
];
