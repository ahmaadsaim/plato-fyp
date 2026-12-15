"use client";

import React, { useEffect, useMemo, useState, useSyncExternalStore, useTransition } from "react";
import { usePageSettled } from "@/lib/usePageSettled";
import { Store } from "lucide-react";
import type { User } from "@/lib/auth";
import type { Tenant } from "@/lib/tenant";
import { createTenantAction, saveTenantCustomizationAction } from "@/app/actions/tenant";
import { AccountMenu } from "./AccountMenu";
import { ProductSearch } from "./ProductSearch";
import { ImageLibrary } from "./ImageLibrary";
import { NewRestaurantOnboarding } from "./NewRestaurantOnboarding";
import { Sidebar } from "./Sidebar";
import { HomeView, type AssistantRequest } from "./HomeView";
import { AssistantPanel, type MadeTheme } from "./AssistantPanel";
import { GeneralSettingsView } from "./GeneralSettingsView";
import { RestaurantMenuCustomizationView } from "./RestaurantMenuCustomizationView";
import { RestaurantThemeCustomizationView } from "./RestaurantThemeCustomizationView";
import { RestaurantDetailsView } from "./RestaurantDetailsView";
import { DeleteRestaurantModal } from "./DeleteRestaurantModal";
import { ThemePicker } from "./ThemePicker";
import { ThemeStudio } from "./ThemeStudio";
import { SalesView } from "./SalesView";
import { OrdersView } from "./OrdersView";
import { StationTabView } from "./StationTabView";
import { IntegrationsView } from "./IntegrationsView";
import { LogoFileButton } from "./LogoFileButton";
import { PlatoWordmark } from "@/components/ui/PlatoWordmark";
import { DarkBackdrop, trackCursorGlow } from "@/components/ui/DarkBackdrop";
import type { ThemeSummary } from "@/lib/theme/types";
import { rememberStore } from "@/lib/selected-store";
import { PANELS, type StaffAccess } from "@/lib/access/panels";
import { StaffRolesView } from "./StaffRolesView";

export type DashboardTab =
  | "home"
  | "orders"
  | "sales"
  | "kds"
  | "pos"
  | "assistant"
  | "general-settings"
  | "restaurant-menu"
  | "restaurant-theme"
  | "restaurant-details"
  | "restaurant-media"
  | "integrations"
  | "staff";

const SIDEBAR_KEY = "plato.sidebar-collapsed";
const sidebarListeners = new Set<() => void>();

function subscribeSidebar(listener: () => void) {
  sidebarListeners.add(listener);
  return () => sidebarListeners.delete(listener);
}

const readSidebarCollapsed = () => localStorage.getItem(SIDEBAR_KEY) === "1";

function writeSidebarCollapsed(collapsed: boolean) {
  localStorage.setItem(SIDEBAR_KEY, collapsed ? "1" : "0");
  sidebarListeners.forEach((listener) => listener());
}

interface DashboardViewProps {
  user: User;
  initialTenants: Tenant[];
  /** By store id: stores the person works in as staff. A store that is not here is their own. */
  staffAccess: Record<string, StaffAccess>;
  /** The store that was open last time, if any. */
  initialStoreSlug?: string;
  themes: ThemeSummary[];
  platformDomain: string;
  platformProtocol: "http" | "https";
  /** Set when the owner returns from connecting an email account. */
  mailResult?: string;
}

export function DashboardView({
  user,
  initialTenants,
  staffAccess,
  initialStoreSlug,
  themes: initialThemes,
  platformDomain,
  platformProtocol,
  mailResult,
}: DashboardViewProps) {
  const [tenants, setTenants] = useState<Tenant[]>(initialTenants);
  const [selectedTenant, setSelectedTenant] = useState<Tenant | null>(
    initialTenants.find((t) => t.slug === initialStoreSlug) ?? initialTenants[0] ?? null
  );

  const selectedSlug = selectedTenant?.slug;
  useEffect(() => {
    if (selectedSlug) rememberStore(selectedSlug);
  }, [selectedSlug]);

  // Active navigation view state
  const [chosenTab, setActiveTab] = useState<DashboardTab>(mailResult ? "integrations" : "home");

  // What the person may open here. Only for show: the server checks every request again.
  const staffRole = selectedTenant ? staffAccess[selectedTenant.id] : undefined;
  const canOpen = (tab: DashboardTab) => !staffRole || staffRole.panels.some((panel) => panel === tab);
  // A tab their role does not open (after switching store, for example) becomes the first one it does.
  // The theme editor hides the sidebar, so it only comes first when it is all they have.
  const firstOpen = PANELS.find((panel) => panel.id !== "restaurant-theme" && canOpen(panel.id))?.id;
  const activeTab: DashboardTab | null = canOpen(chosenTab) ? chosenTab : firstOpen ?? (canOpen("restaurant-theme") ? "restaurant-theme" : null);
  const ownsAStore = tenants.length === 0 || tenants.some((t) => !staffAccess[t.id]);
  // On a fresh load, page entrances wait until the page has finished loading (see globals.css).
  const settled = usePageSettled();

  // The theme editor fills the window; this is where its Back button returns to
  const [returnTab, setReturnTab] = useState<DashboardTab>("home");
  const isThemeEditor = activeTab === "restaurant-theme" && !!selectedTenant;

  // A dish picked in the header search, for the menu screen to open in its editor
  const [editRequest, setEditRequest] = useState<{ itemId: string; nonce: number } | null>(null);

  // Sidebar: hidden or shown on wide screens (remembered), or opened over the page on phones
  const isSidebarCollapsed = useSyncExternalStore(subscribeSidebar, readSidebarCollapsed, () => false);
  const [isMobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  // A first-time owner gets the setup wizard as their home screen
  const [isOnboarding, setOnboarding] = useState(initialTenants.length === 0);

  // The owner's theme list grows when they make a theme.
  const [madeThemes, setMadeThemes] = useState<ThemeSummary[]>([]);
  const themes = useMemo(
    () => [...initialThemes.filter((t) => !madeThemes.some((m) => m.id === t.id)), ...madeThemes],
    [initialThemes, madeThemes]
  );
  const [studio, setStudio] = useState<{ file?: File; made?: MadeTheme } | null>(null);
  const [themeToTry, setThemeToTry] = useState<string | null>(null);
  const [assistantRequest, setAssistantRequest] = useState<(AssistantRequest & { nonce: number }) | null>(null);
  const [assistantOpen, setAssistantOpen] = useState(false);

  // Inline Quick Create Modal
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [nameInput, setNameInput] = useState("");
  const [newTenantThemeId, setNewTenantThemeId] = useState("crunch-counter");
  const [createError, setCreateError] = useState<string | null>(null);
  const [logoInput, setLogoInput] = useState("");
  const [isPending, startTransition] = useTransition();

  // Delete Restaurant Modal State
  const [tenantToDelete, setTenantToDelete] = useState<Tenant | null>(null);

  const handleDeleteSuccess = (deletedTenant: Tenant) => {
    const remaining = tenants.filter((t) => t.id !== deletedTenant.id);
    setTenants(remaining);
    if (selectedTenant?.id === deletedTenant.id) {
      setSelectedTenant(remaining.length > 0 ? remaining[0] : null);
      setActiveTab("home");
      setOnboarding(remaining.length === 0);
    }
    setTenantToDelete(null);
  };

  const navigate = (tab: DashboardTab) => {
    // The wizard stays up after creating the first store, until the owner moves on.
    setOnboarding(tenants.length === 0);
    setMobileSidebarOpen(false);
    if (tab === "restaurant-theme" && activeTab && activeTab !== tab) setReturnTab(activeTab);
    setActiveTab(tab);
  };

  const toggleSidebar = () => {
    if (window.matchMedia("(min-width: 768px)").matches) writeSidebarCollapsed(!isSidebarCollapsed);
    else setMobileSidebarOpen((open) => !open);
  };

  const handleSelectRestaurantTab = (
    tenant: Tenant,
    tab: "restaurant-menu" | "restaurant-theme" | "restaurant-details"
  ) => {
    setSelectedTenant(tenant);
    navigate(tab);
    setOnboarding(false);
  };

  /** Opens Products with the editor ready: for one dish, or "new" for a blank one. */
  const openEditor = (itemId: string) => {
    setEditRequest((previous) => ({ itemId, nonce: (previous?.nonce ?? 0) + 1 }));
    navigate("restaurant-menu");
  };

  const handleCreateTenant = (e: React.FormEvent) => {
    e.preventDefault();
    setCreateError(null);

    const formData = new FormData();
    formData.append("name", nameInput);
    formData.append("themeId", newTenantThemeId);

    startTransition(async () => {
      const result = await createTenantAction(null, formData);
      if (result.error) {
        setCreateError(result.error);
      } else if (result.tenant) {
        const newT: Tenant = {
          id: result.tenant.id,
          user_id: user.id,
          name: result.tenant.name,
          slug: result.tenant.slug,
          theme_id: newTenantThemeId,
          theme_source: "LOCAL",
          created_at: new Date().toISOString(),
        };
        if (logoInput) {
          const saved = await saveTenantCustomizationAction(newT.slug, {
            name: newT.name,
            logo: logoInput,
            themeId: newTenantThemeId,
          });
          if (!saved.success) alert("Your restaurant was created, but the logo was not saved. Add it in Store Details.");
        }
        setTenants((prev) => [newT, ...prev.filter((t) => t.id !== newT.id)]);
        setSelectedTenant(newT);
        setOnboarding(false);
        setNameInput("");
        setLogoInput("");
        setShowCreateModal(false);
      }
    });
  };

  const handleTenantCreatedFromGuide = (newTenant: Tenant) => {
    setTenants((prev) => [newTenant, ...prev.filter((t) => t.id !== newTenant.id)]);
    setSelectedTenant(newTenant);
  };

  const handleUpdateTenantName = (newName: string) => {
    if (!selectedTenant) return;
    const updated = { ...selectedTenant, name: newName };
    setSelectedTenant(updated);
    setTenants((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
  };

  // Active storefront preview URL
  const activeUrl = selectedTenant
    ? `${platformProtocol}://${selectedTenant.slug}.${platformDomain}`
    : null;

  return (
    <div data-dashboard className="min-h-screen bg-[#F6F6F7] text-zinc-900 flex flex-col font-sans selection:bg-lime-500 selection:text-black">
      {/* Top bar: logo, dish search, store and account menu */}
      <header
        onPointerMove={trackCursorGlow}
        className="group/glow sticky top-0 z-40 w-full h-16 px-5 sm:px-10 lg:px-16 grid grid-cols-[auto_minmax(0,1fr)_auto] md:grid-cols-[1fr_minmax(0,34rem)_1fr] items-center gap-3 sm:gap-4"
      >
        {/* Dark bar with curved corners below, and a faint light that follows the cursor */}
        <DarkBackdrop bar />
        <button
          type="button"
          data-texture-disabled
          onClick={() => navigate("home")}
          className="justify-self-start rounded-lg cursor-pointer"
        >
          <PlatoWordmark className="h-8 w-auto text-lime-400" />
        </button>

        {canOpen("restaurant-menu") ? (
          <ProductSearch
            tenant={selectedTenant}
            onSelectProduct={(itemId) => {
              if (selectedTenant) openEditor(itemId);
            }}
          />
        ) : (
          <span />
        )}

        <div className="justify-self-end">
          <AccountMenu
            user={user}
            tenants={tenants}
            selectedTenant={selectedTenant}
            onSelectTenant={(t) => {
              setEditRequest(null);
              setSelectedTenant(t);
            }}
            onOpenCreate={
              ownsAStore
                ? () => {
                    // New stores go through the setup wizard, so they pick a plan too.
                    setMobileSidebarOpen(false);
                    // The wizard sits on Home, which the open store's role may not include.
                    if (staffRole) setSelectedTenant(tenants.find((t) => !staffAccess[t.id]) ?? null);
                    setActiveTab("home");
                    setOnboarding(true);
                  }
                : undefined
            }
            platformDomain={platformDomain}
            platformProtocol={platformProtocol}
          />
        </div>
      </header>

      {/* Main Layout Container (Sidebar + Content Workspace) */}
      <div className="relative flex-1 flex w-full">
        {!isThemeEditor && (
          <Sidebar
            activeTab={activeTab}
            canOpen={canOpen}
            hasStore={!!selectedTenant}
            isCollapsed={isSidebarCollapsed}
            isMobileOpen={isMobileSidebarOpen}
            onNavigate={navigate}
            onToggle={toggleSidebar}
          />
        )}

        {/* Center Workspace Content */}
        <main
          className={
            isThemeEditor
              ? "flex flex-1 min-w-0 bg-[#F6F6F7]"
              : "flex-1 bg-[#F6F6F7] p-4 sm:p-8 max-w-5xl mx-auto overflow-y-auto"
          }
        >
          {/*
            A new key on each page, so each one eases in when it opens. Only the tab: the pages
            already reset themselves for another store, and keying on the store would restart the
            setup wizard the moment it creates one.
          */}
          <div
            key={activeTab}
            className={isThemeEditor ? "flex flex-1 min-w-0" : "dash-enter space-y-8"}
            data-waiting={settled ? undefined : ""}
          >
          {activeTab === null && (
            <div className="rounded-2xl border border-zinc-200 bg-white p-8 text-center">
              <h2 className="text-lg font-bold text-zinc-900">Nothing to open yet</h2>
              <p className="mt-1 text-sm text-zinc-500">
                You are on the staff of {selectedTenant?.name}, but your role does not open any panel. Ask the store&apos;s owner to change it, then reload this page.
              </p>
            </div>
          )}

          {activeTab === "staff" && selectedTenant && <StaffRolesView key={selectedTenant.id} slug={selectedTenant.slug} storeName={selectedTenant.name} />}

          {activeTab === "home" &&
            (selectedTenant && activeUrl && !isOnboarding ? (
              <HomeView
                key={selectedTenant.id}
                userName={user.name}
                storeName={selectedTenant.name}
                storeUrl={activeUrl}
                canOpen={canOpen}
                onAsk={(request) => {
                  setAssistantRequest({ ...request, nonce: Date.now() });
                  setAssistantOpen(true);
                }}
                onAddProduct={() => openEditor("new")}
                onChooseTheme={() => navigate("restaurant-theme")}
              />
            ) : (
              <NewRestaurantOnboarding
                themes={themes}
                onTenantCreated={handleTenantCreatedFromGuide}
                onNavigateToTab={handleSelectRestaurantTab}
                platformDomain={platformDomain}
                platformProtocol={platformProtocol}
                existingTenantsCount={tenants.length}
                onClose={tenants.length > 0 ? () => setOnboarding(false) : undefined}
                onFinish={(tenant) => {
                  setSelectedTenant(tenant);
                  setActiveTab("home");
                  setOnboarding(false);
                }}
              />
            ))}

          {activeTab === "orders" &&
            (selectedTenant ? (
              <OrdersView key={selectedTenant.slug} slug={selectedTenant.slug} storeName={selectedTenant.name} />
            ) : (
              <p className="text-sm text-zinc-500">Create a store to see its orders here.</p>
            ))}

          {activeTab === "sales" &&
            (selectedTenant ? (
              <SalesView key={selectedTenant.slug} slug={selectedTenant.slug} storeName={selectedTenant.name} onOpenOrders={() => navigate("orders")} />
            ) : (
              <p className="text-sm text-zinc-500">Create a store to see its sales here.</p>
            ))}

          {(activeTab === "kds" || activeTab === "pos") &&
            (selectedTenant ? (
              <StationTabView key={`${activeTab}-${selectedTenant.slug}`} kind={activeTab} slug={selectedTenant.slug} onOpenProducts={canOpen("restaurant-menu") ? () => navigate("restaurant-menu") : undefined} />
            ) : (
              <p className="text-sm text-zinc-500">Create a store first.</p>
            ))}

          {activeTab === "integrations" &&
            (selectedTenant ? (
              <IntegrationsView key={selectedTenant.slug} slug={selectedTenant.slug} storeName={selectedTenant.name} initialMessage={mailResult} />
            ) : (
              <p className="text-sm text-zinc-500">Create a store to connect services to it.</p>
            ))}

          {/* TAB 3: GENERAL SETTINGS */}
          {activeTab === "general-settings" && (
            <GeneralSettingsView
              user={user}
              platformDomain={platformDomain}
              platformProtocol={platformProtocol}
              totalRestaurants={tenants.length}
            />
          )}

          {/* TAB 4: RESTAURANT MENU CUSTOMIZATION */}
          {activeTab === "restaurant-menu" && (
            <>
              {selectedTenant ? (
                <RestaurantMenuCustomizationView
                  key={selectedTenant.id}
                  editRequest={editRequest}
                  onEditRequestHandled={() => setEditRequest(null)}
                  tenant={selectedTenant}
                  allTenants={tenants}
                  onSelectTenant={(t) => setSelectedTenant(t)}
                  platformDomain={platformDomain}
                  platformProtocol={platformProtocol}
                />
              ) : (
                <div className="rounded-2xl border border-zinc-200 bg-white p-8 text-center space-y-3">
                  <p className="text-sm font-semibold text-zinc-800">
                    No restaurant selected
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowCreateModal(true)}
                    className="px-4 py-2 rounded-lg bg-lime-500 text-black font-bold text-xs"
                  >
                    Create a Restaurant First
                  </button>
                </div>
              )}
            </>
          )}

          {/* TAB 5: RESTAURANT THEME CUSTOMIZATION */}
          {activeTab === "restaurant-theme" && (
            <>
              {selectedTenant ? (
                <RestaurantThemeCustomizationView
                  key={selectedTenant.id}
                  themes={themes}
                  tenant={selectedTenant}
                  tryThemeId={themeToTry}
                  onBack={() => {
                    setThemeToTry(null);
                    navigate(returnTab);
                  }}
                  platformDomain={platformDomain}
                  platformProtocol={platformProtocol}
                />
              ) : (
                <div className="rounded-2xl border border-zinc-200 bg-white p-8 text-center space-y-3">
                  <p className="text-sm font-semibold text-zinc-800">
                    No restaurant selected
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowCreateModal(true)}
                    className="px-4 py-2 rounded-lg bg-lime-500 text-black font-bold text-xs"
                  >
                    Create a Restaurant First
                  </button>
                </div>
              )}
            </>
          )}

          {/* TAB 6: RESTAURANT DETAILS & HOURS */}
          {activeTab === "restaurant-media" && selectedTenant && (
            <div className="space-y-5 max-w-5xl">
              <div className="border-b border-zinc-200 pb-5">
                <h2 className="text-2xl font-extrabold tracking-tight text-zinc-900">Image Library</h2>
                <p className="text-xs sm:text-sm text-zinc-600 mt-1">
                  Pictures for {selectedTenant.name}. Upload once, then choose them for dishes or your logo.
                </p>
              </div>
              <ImageLibrary key={selectedTenant.id} slug={selectedTenant.slug} />
            </div>
          )}

          {activeTab === "restaurant-details" && (
            <>
              {selectedTenant ? (
                <RestaurantDetailsView
                  key={selectedTenant.id}
                  tenant={selectedTenant}
                  platformDomain={platformDomain}
                  platformProtocol={platformProtocol}
                  onUpdateTenantName={handleUpdateTenantName}
                  onRequestDelete={staffRole ? undefined : () => setTenantToDelete(selectedTenant)}
                />
              ) : (
                <div className="rounded-2xl border border-zinc-200 bg-white p-8 text-center space-y-3">
                  <p className="text-sm font-semibold text-zinc-800">
                    No restaurant selected
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowCreateModal(true)}
                    className="px-4 py-2 rounded-lg bg-lime-500 text-black font-bold text-xs"
                  >
                    Create a Restaurant First
                  </button>
                </div>
              )}
            </>
          )}
          </div>
        </main>

        {assistantOpen && !isThemeEditor && canOpen("home") && (
          <AssistantPanel
            storeName={selectedTenant?.name ?? ""}
            storeSlug={selectedTenant?.slug ?? ""}
            canOpen={canOpen}
            request={assistantRequest}
            onRequestHandled={() => setAssistantRequest(null)}
            onClose={() => setAssistantOpen(false)}
            onAddProduct={() => openEditor("new")}
            onChooseTheme={() => navigate("restaurant-theme")}
            onOpenSales={(panel) => navigate(panel)}
            onOpenProducts={() => navigate("restaurant-menu")}
            onReviewTheme={(made) => setStudio({ made })}
            onThemeSaved={(theme) => setMadeThemes((current) => [...current.filter((t) => t.id !== theme.id), theme])}
            onTryTheme={(themeId) => {
              setThemeToTry(themeId);
              navigate("restaurant-theme");
            }}
          />
        )}
      </div>

      {/* Quick Create Restaurant Modal */}
      {studio && selectedTenant && (
        <ThemeStudio
          slug={selectedTenant.slug}
          userName={user.name}
          initialFile={studio.file}
          initialResult={studio.made && { theme: studio.made.summary, names: studio.made.names, description: studio.made.description, report: studio.made.report }}
          onClose={() => setStudio(null)}
          onSaved={(theme) => setMadeThemes((current) => [...current.filter((t) => t.id !== theme.id), theme])}
          onApply={(themeId) => {
            setStudio(null);
            setThemeToTry(themeId);
            navigate("restaurant-theme");
          }}
        />
      )}

      {showCreateModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl border border-zinc-200 bg-white p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-zinc-100 pb-3">
              <div className="flex items-center gap-2">
                <Store className="w-4 h-4 text-lime-600" />
                <h3 className="text-sm font-bold text-zinc-900">Create New Restaurant</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="text-xs text-zinc-400 hover:text-zinc-700 cursor-pointer"
              >
                ✕
              </button>
            </div>

            {createError && (
              <div className="p-3 text-xs rounded-lg bg-red-50 border border-red-200 text-red-700">
                {createError}
              </div>
            )}

            <form onSubmit={handleCreateTenant} className="space-y-4">
              <div>
                <label
                  htmlFor="modal-restaurant-name"
                  className="block text-xs font-medium text-zinc-700 mb-1.5"
                >
                  Restaurant Name <span className="text-lime-600">*</span>
                </label>
                <input
                  id="modal-restaurant-name"
                  type="text"
                  required
                  autoFocus
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  placeholder="e.g. Bella Roma Kitchen"
                  className="w-full px-3.5 py-2.5 rounded-lg bg-white border border-zinc-300 text-zinc-900 placeholder-zinc-400 text-xs focus:outline-none focus:border-lime-500 transition-colors"
                />
              </div>

              <div>
                <span className="block text-xs font-medium text-zinc-700 mb-1.5">Logo (optional)</span>
                <div className="flex items-center gap-3">
                  {logoInput ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={logoInput} alt="Logo preview" className="w-12 h-12 rounded-xl object-contain border border-zinc-200 bg-white" />
                  ) : (
                    <div className="w-12 h-12 rounded-xl border border-dashed border-zinc-300 bg-zinc-50" />
                  )}
                  <LogoFileButton label={logoInput ? "Replace logo" : "Upload logo"} onPick={setLogoInput} />
                  {logoInput && (
                    <button type="button" onClick={() => setLogoInput("")} className="text-xs font-semibold text-red-600 hover:underline cursor-pointer">
                      Remove
                    </button>
                  )}
                </div>
              </div>

              <div>
                <span className="block text-xs font-medium text-zinc-700 mb-1.5">Theme / Template</span>
                <ThemePicker themes={themes} value={newTenantThemeId} onChange={setNewTenantThemeId} />
              </div>

              {nameInput.trim() && (
                <div className="p-3 rounded-lg bg-zinc-50 border border-zinc-200 text-xs text-zinc-600 flex items-center gap-2">
                  <span className="text-zinc-500">Subdomain:</span>
                  <span className="text-lime-700 font-mono font-semibold truncate">
                    {nameInput.toLowerCase().replace(/[^a-z0-9]/g, "-")}.{platformDomain}
                  </span>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-3 py-1.5 rounded-lg border border-zinc-300 bg-white text-xs text-zinc-700 hover:bg-zinc-50 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending || !nameInput.trim()}
                  className="px-4 py-1.5 rounded-lg bg-lime-500 hover:bg-lime-400 text-black font-bold text-xs transition-colors disabled:opacity-50 cursor-pointer shadow-xs"
                >
                  {isPending ? "Creating..." : "Create Restaurant"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Password-Protected Delete Restaurant Modal */}
      {tenantToDelete && (
        <DeleteRestaurantModal
          tenant={tenantToDelete}
          platformDomain={platformDomain}
          onClose={() => setTenantToDelete(null)}
          onSuccess={handleDeleteSuccess}
        />
      )}
    </div>
  );
}
