"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  HiOutlineHome,
  HiOutlineDocumentText,
  HiOutlineCreditCard,
  HiOutlineChartBar,
  HiOutlineCog,
  HiOutlineLightningBolt,
  HiOutlineBell,
  HiOutlineSupport,
  HiOutlineUserGroup,
  HiOutlineCash,
  HiOutlineClipboardList,
  HiOutlineChevronLeft,
  HiOutlineChevronRight,
} from "react-icons/hi";
import { FaBolt } from "react-icons/fa";
import useStore from "@/store/useStore";
import { cn } from "@/utils/helpers";

const consumerLinks = [
  { href: "/overview", label: "Dashboard", icon: HiOutlineHome },
  { href: "/bills", label: "My Bills", icon: HiOutlineDocumentText },
  { href: "/payments", label: "Payments", icon: HiOutlineCreditCard },
  { href: "/meters", label: "Meter Readings", icon: HiOutlineLightningBolt },
  { href: "/analytics", label: "Analytics", icon: HiOutlineChartBar },
  { href: "/complaints", label: "Complaints", icon: HiOutlineSupport },
  { href: "/notifications", label: "Notifications", icon: HiOutlineBell },
  { href: "/profile", label: "Profile", icon: HiOutlineCog },
];

const adminLinks = [
  { href: "/dashboard", label: "Dashboard", icon: HiOutlineHome },
  { href: "/consumers", label: "Consumers", icon: HiOutlineUserGroup },
  { href: "/readings", label: "Meter Readings", icon: HiOutlineLightningBolt },
  { href: "/tariffs", label: "Tariff Rates", icon: HiOutlineCash },
  { href: "/billing", label: "Generate Bills", icon: HiOutlineClipboardList },
  { href: "/reports", label: "Reports", icon: HiOutlineChartBar },
  { href: "/manage-complaints", label: "Complaints", icon: HiOutlineSupport },
];

export default function Sidebar() {
  const { user, sidebarOpen, toggleSidebar } = useStore();
  const pathname = usePathname();
  const isAdmin = user?.role === "admin";
  const links = isAdmin ? adminLinks : consumerLinks;

  return (
    <>
      {/* Mobile overlay */}
      <AnimatePresence>
        {sidebarOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 z-40 lg:hidden"
            onClick={toggleSidebar}
          />
        )}
      </AnimatePresence>

      <motion.aside
        initial={false}
        animate={{ width: sidebarOpen ? 260 : 72 }}
        className={cn(
          "fixed top-0 left-0 h-full z-50 flex flex-col",
          "bg-[var(--sidebar-bg)] text-[var(--sidebar-text)]",
          "border-r border-slate-700/50 shadow-xl",
          "transition-all duration-300",
          !sidebarOpen && "lg:w-[72px]",
          sidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        )}
      >
        {/* Logo */}
        <div className="flex items-center gap-3 px-4 h-16 border-b border-slate-700/50">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-orange-500 to-orange-600 flex items-center justify-center flex-shrink-0 shadow-lg shadow-orange-500/20">
            <FaBolt className="text-white text-lg" />
          </div>
          <AnimatePresence>
            {sidebarOpen && (
              <motion.div
                initial={{ opacity: 0, width: 0 }}
                animate={{ opacity: 1, width: "auto" }}
                exit={{ opacity: 0, width: 0 }}
                className="overflow-hidden whitespace-nowrap"
              >
                <h1 className="text-xl font-bold gradient-text">VoltBill</h1>
                <p className="text-[10px] text-slate-400 -mt-0.5">Smart Energy Management</p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Nav Links */}
        <nav className="flex-1 py-4 px-2 space-y-1 overflow-y-auto">
          {links.map((link) => {
            const isActive = pathname === link.href;
            return (
              <Link key={link.href} href={link.href}>
                <motion.div
                  whileHover={{ x: 4 }}
                  whileTap={{ scale: 0.98 }}
                  className={cn(
                    "flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200",
                    isActive
                      ? "bg-gradient-to-r from-orange-500/20 to-orange-600/10 text-orange-400 border border-orange-500/20"
                      : "text-slate-400 hover:text-white hover:bg-white/5"
                  )}
                >
                  <link.icon
                    className={cn(
                      "text-xl flex-shrink-0",
                      isActive ? "text-orange-400" : "text-slate-500"
                    )}
                  />
                  <AnimatePresence>
                    {sidebarOpen && (
                      <motion.span
                        initial={{ opacity: 0, width: 0 }}
                        animate={{ opacity: 1, width: "auto" }}
                        exit={{ opacity: 0, width: 0 }}
                        className="overflow-hidden whitespace-nowrap"
                      >
                        {link.label}
                      </motion.span>
                    )}
                  </AnimatePresence>
                  {isActive && (
                    <motion.div
                      layoutId="activeIndicator"
                      className="absolute left-0 w-1 h-8 bg-orange-500 rounded-r-full"
                    />
                  )}
                </motion.div>
              </Link>
            );
          })}
        </nav>

        {/* Toggle Button */}
        <button
          onClick={toggleSidebar}
          className="hidden lg:flex items-center justify-center h-12 border-t border-slate-700/50 text-slate-400 hover:text-white transition-colors"
        >
          {sidebarOpen ? <HiOutlineChevronLeft size={20} /> : <HiOutlineChevronRight size={20} />}
        </button>
      </motion.aside>
    </>
  );
}
