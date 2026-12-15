"use client";

import React, { useEffect, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import { SignOutForm } from "@/components/platform/auth/SignOutForm";
import type { User } from "@/lib/auth";
import type { Tenant } from "@/lib/tenant";

interface AccountMenuProps {
  user: User;
  tenants: Tenant[];
  selectedTenant: Tenant | null;
  onSelectTenant: (tenant: Tenant) => void;
  /** Left out for people who only work in someone else's store. */
  onOpenCreate?: () => void;
  platformDomain: string;
  platformProtocol: string;
}

/** The header's store button: switch store, preview it, or sign out. */
export function AccountMenu({
  user,
  tenants,
  selectedTenant,
  onSelectTenant,
  onOpenCreate,
  platformDomain,
  platformProtocol,
}: AccountMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const storeUrl = (tenant: Tenant) => `${platformProtocol}://${tenant.slug}.${platformDomain}`;

  useEffect(() => {
    if (!isOpen) return;
    const onMouseDown = (event: MouseEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) setIsOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsOpen(false);
    };
    document.addEventListener("mousedown", onMouseDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onMouseDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [isOpen]);

  const storeName = selectedTenant?.name ?? "No store yet";

  return (
    <div className="relative" ref={menuRef}>
      <button
        type="button"
        data-texture-disabled
        onClick={() => setIsOpen(!isOpen)}
        aria-expanded={isOpen}
        aria-label={`Store and account menu: ${storeName}`}
        className="flex items-center gap-2.5 h-11 pl-1 pr-1 sm:pr-3 rounded-xl hover:bg-white/10 transition-colors cursor-pointer"
      >
        <span className="w-9 h-9 rounded-xl bg-lime-500 text-black flex items-center justify-center text-sm font-black uppercase shadow-xs">
          {selectedTenant?.name[0] ?? "+"}
        </span>
        <span className="hidden sm:block max-w-[160px] truncate text-xs font-bold uppercase tracking-wide text-white">
          {storeName}
        </span>
        <ChevronDown
          className={`hidden sm:block w-3.5 h-3.5 text-zinc-400 transition-transform ${isOpen ? "rotate-180" : ""}`}
        />
      </button>

      {isOpen && (
        <div className="absolute right-0 top-full mt-3 w-72 rounded-2xl border border-zinc-200 bg-white py-2 shadow-xl z-50">
          {selectedTenant && (
            <div className="flex items-center gap-3 px-4 py-2 border-b border-zinc-100">
              <span className="min-w-0 flex-1 truncate text-xs text-zinc-500">
                {selectedTenant.slug}.{platformDomain}
              </span>
              <a
                href={storeUrl(selectedTenant)}
                target="_blank"
                rel="noreferrer"
                onClick={() => setIsOpen(false)}
                className="text-xs font-bold text-lime-700 hover:underline"
              >
                Preview
              </a>
            </div>
          )}

          <p className="px-4 pt-3 pb-1 text-[10px] font-bold uppercase tracking-wider text-zinc-400">
            Switch store
          </p>
          <div className="max-h-56 overflow-y-auto">
            {tenants.map((tenant) => {
              const isSelected = selectedTenant?.id === tenant.id;
              // Stores that share a name are told apart by their address.
              const sharesName = tenants.some((t) => t.id !== tenant.id && t.name === tenant.name);
              return (
                <button
                  key={tenant.id}
                  type="button"
                  onClick={() => {
                    onSelectTenant(tenant);
                    setIsOpen(false);
                  }}
                  aria-current={isSelected}
                  className="w-full flex items-center gap-2 px-4 py-2 text-left text-xs hover:bg-zinc-50 cursor-pointer"
                >
                  <span className={`truncate ${isSelected ? "font-bold text-zinc-900" : "font-medium text-zinc-600"}`}>
                    {tenant.name}
                  </span>
                  {sharesName && <span className="truncate text-[10px] text-zinc-400">{tenant.slug}</span>}
                  {isSelected && <Check className="w-3.5 h-3.5 ml-auto text-lime-600 flex-shrink-0" />}
                </button>
              );
            })}
          </div>

          {onOpenCreate && (
            <button
              type="button"
              onClick={() => {
                setIsOpen(false);
                onOpenCreate();
              }}
              className="w-full px-4 py-2 text-left text-xs font-semibold text-lime-700 hover:bg-zinc-50 cursor-pointer"
            >
              Add another restaurant
            </button>
          )}

          <div className="mt-1 pt-3 pb-1 px-4 border-t border-zinc-100">
            <p className="truncate text-xs font-semibold text-zinc-900">{user.name}</p>
            <p className="truncate text-[11px] text-zinc-500">{user.email}</p>
            <SignOutForm size="text" className="mt-2.5 inline-flex items-center gap-1.5 text-xs font-bold text-red-600 hover:underline cursor-pointer">
              Log out
            </SignOutForm>
          </div>
        </div>
      )}
    </div>
  );
}
