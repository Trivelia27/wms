"use client"

import { useState } from "react"
import {
  LayoutDashboard,
  ArrowDownToLine,
  ArrowUpFromLine,
  BookOpen,
  Package,
  FileText,
  ChevronLeft,
  ChevronRight,
  Warehouse,
} from "lucide-react"
import { cn } from "@/lib/utils"

interface AppSidebarProps {
  activeTab: string
  onTabChange: (tab: string) => void
}

const navItems = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "inbound", label: "Inbound", icon: ArrowDownToLine },
  { id: "outbound", label: "Outbound", icon: ArrowUpFromLine },
  { id: "stock-ledger", label: "Stock Ledger", icon: BookOpen },
  { id: "inventory", label: "FEFO Inventory", icon: Package },
  { id: "reports", label: "Reports", icon: FileText },
]

export function AppSidebar({ activeTab, onTabChange }: AppSidebarProps) {
  const [collapsed, setCollapsed] = useState(false)

  return (
    <aside
      className={cn(
        "flex flex-col border-r border-border bg-[#1a1a2e] text-[#e0e0e0] transition-all duration-300",
        collapsed ? "w-16" : "w-64"
      )}
    >
      {/* Logo */}
      <div className="flex h-16 items-center gap-3 border-b border-[#2a2a4a] px-4">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#dd1d21] text-[#ffffff]">
          <Warehouse className="h-5 w-5" />
        </div>
        {!collapsed && (
          <div className="flex flex-col">
            <span className="text-sm font-bold tracking-wide text-[#fbcd04]">TrianaWMS</span>
            <span className="text-[10px] text-[#999]">Shell CKB Warehouse</span>
          </div>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-2">
        <ul className="flex flex-col gap-1">
          {navItems.map((item) => {
            const Icon = item.icon
            const isActive = activeTab === item.id
            return (
              <li key={item.id}>
                <button
                  onClick={() => onTabChange(item.id)}
                  className={cn(
                    "flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all",
                    isActive
                      ? "bg-[#dd1d21] text-[#ffffff]"
                      : "text-[#b0b0b0] hover:bg-[#2a2a4a] hover:text-[#ffffff]",
                    collapsed && "justify-center px-2"
                  )}
                  title={collapsed ? item.label : undefined}
                >
                  <Icon className="h-4.5 w-4.5 shrink-0" />
                  {!collapsed && <span>{item.label}</span>}
                </button>
              </li>
            )
          })}
        </ul>
      </nav>

      {/* Collapse toggle */}
      <div className="border-t border-[#2a2a4a] p-2">
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="flex w-full items-center justify-center rounded-lg py-2 text-[#999] hover:bg-[#2a2a4a] hover:text-[#ffffff] transition-colors"
        >
          {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
        </button>
      </div>
    </aside>
  )
}
