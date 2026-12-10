import type { UserRole } from "@/types/database.types";
import {
  LayoutDashboard,
  BookOpen,
  Users,
  GraduationCap,
  FileCheck,
  BarChart3,
  Award,
  HelpCircle,
  Settings,
  Layers,
  Megaphone,
  LifeBuoy,
  Mail,
  Languages,
  ShoppingBag,
  Bookmark,
  Contact,
  type LucideIcon,
} from "lucide-react";

export type NavItem = {
  label: string;
  /** Key in the Nav message namespace; falls back to label when absent. */
  labelKey?: string;
  href: string;
  icon: LucideIcon;
};

export type NavSection = {
  title: string;
  items: NavItem[];
};

const receptionNav: NavSection[] = [
  {
    title: "Overview",
    items: [{ label: "Dashboard", href: "/admin/dashboard", icon: LayoutDashboard }],
  },
  {
    title: "Sell",
    items: [{ label: "Orders", href: "/admin/orders", icon: ShoppingBag }],
  },
];

const registrarNav: NavSection[] = [
  {
    title: "Overview",
    items: [{ label: "Dashboard", href: "/admin/dashboard", icon: LayoutDashboard }],
  },
  {
    title: "People",
    items: [
      { label: "Students", href: "/admin/students", icon: Contact },
      { label: "Enrollments", href: "/admin/enrollments", icon: GraduationCap },
    ],
  },
];

export const roleNavSections: Record<UserRole, NavSection[]> = {
  admin: [
    {
      title: "Overview",
      items: [{ label: "Dashboard", href: "/admin/dashboard", icon: LayoutDashboard }],
    },
    {
      title: "Learn",
      items: [
        { label: "Courses Management", href: "/admin/courses", icon: BookOpen },
        { label: "Lesson Questions", href: "/admin/questions", icon: HelpCircle },
        { label: "Quizzes", href: "/admin/quizzes", icon: HelpCircle },
        { label: "Assignments", href: "/admin/assignments", icon: FileCheck },
        { label: "Enrollments", href: "/admin/enrollments", icon: GraduationCap },
        { label: "Certificates", href: "/admin/certificates", icon: Award },
      ],
    },
    {
      title: "Sell",
      items: [
        { label: "Orders", href: "/admin/orders", icon: ShoppingBag },
        { label: "Groups & Bundles", href: "/admin/groups", icon: Layers },
      ],
    },
    {
      title: "Engage",
      items: [
        { label: "Announcements", href: "/admin/announcements", icon: Megaphone },
        { label: "Support", href: "/admin/support", icon: LifeBuoy },
      ],
    },
    {
      title: "People",
      items: [
        { label: "Students", href: "/admin/students", icon: Contact },
        { label: "Users & Roles", href: "/admin/users", icon: Users },
      ],
    },
    {
      title: "System",
      items: [
        { label: "System Reports", href: "/admin/reports", icon: BarChart3 },
        { label: "Settings", href: "/admin/settings", icon: Settings },
        { label: "Email", href: "/admin/settings/email", icon: Mail },
        { label: "Translations", href: "/admin/settings/translations", icon: Languages },
      ],
    },
  ],
  reception: receptionNav,
  registrar: registrarNav,
  instructor: [
    {
      title: "Teaching",
      items: [
        { label: "Dashboard", href: "/instructor/dashboard", icon: LayoutDashboard },
        { label: "Lesson Questions", href: "/instructor/questions", icon: HelpCircle },
        { label: "My Courses", href: "/instructor/courses", icon: BookOpen },
        { label: "Enrolled Students", href: "/instructor/students", icon: Users },
        { label: "Assignments", href: "/instructor/assignments", icon: FileCheck },
        { label: "Quizzes", href: "/instructor/quizzes", icon: HelpCircle },
      ],
    },
    {
      title: "Account",
      items: [
        { label: "Announcements", href: "/student/announcements", icon: Megaphone },
        { label: "Support", href: "/student/support", icon: LifeBuoy },
        { label: "Settings", href: "/student/settings", icon: Settings },
      ],
    },
  ],
  student: [
    {
      title: "Learning",
      items: [
        {
          label: "Dashboard",
          labelKey: "dashboard",
          href: "/student/dashboard",
          icon: LayoutDashboard,
        },
        { label: "My Learning", labelKey: "myLearning", href: "/student/courses", icon: BookOpen },
        {
          label: "Saved Lessons",
          labelKey: "savedLessons",
          href: "/student/bookmarks",
          icon: Bookmark,
        },
        {
          label: "Course Catalog",
          labelKey: "courseCatalog",
          href: "/courses",
          icon: GraduationCap,
        },
        {
          label: "Certificates",
          labelKey: "certificates",
          href: "/student/certificates",
          icon: Award,
        },
        { label: "Orders", labelKey: "orders", href: "/student/orders", icon: ShoppingBag },
      ],
    },
    {
      title: "Account",
      items: [
        {
          label: "Announcements",
          labelKey: "announcements",
          href: "/student/announcements",
          icon: Megaphone,
        },
        { label: "Support", labelKey: "support", href: "/student/support", icon: LifeBuoy },
        { label: "Settings", labelKey: "settings", href: "/student/settings", icon: Settings },
      ],
    },
  ],
};

/** Exact-match paths so nested settings routes don't light up the parent Settings item. */
const EXACT_ACTIVE_HREFS = new Set(["/admin/settings", "/student/settings"]);

export function isNavItemActive(pathname: string, href: string): boolean {
  if (EXACT_ACTIVE_HREFS.has(href)) {
    return pathname === href;
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}
