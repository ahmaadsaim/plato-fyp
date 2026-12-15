"use client";

import React, { useState, useEffect } from "react";
import {
  Utensils,
  Plus,
  Search,
  Check,
  Edit2,
  Trash2,
  ExternalLink,
  Store,
  Sparkles,
  Tag,
  Eye,
  EyeOff,
  AlertCircle,
  X,
  Flame,
} from "lucide-react";
import type { Tenant } from "@/lib/tenant";
import { getStoreMenuAction, saveStoreMenuAction } from "@/app/actions/tenant";
import type { DiscountType, MenuItem } from "@/lib/store/types";
import { imageUrl } from "@/lib/media/url";
import { ImagePicker } from "./ImageLibrary";

interface RestaurantMenuCustomizationViewProps {
  tenant: Tenant;
  allTenants: Tenant[];
  onSelectTenant: (tenant: Tenant) => void;
  platformDomain: string;
  platformProtocol: string;
  /** A dish to open in the editor once the menu has loaded; `nonce` changes on every request. */
  editRequest?: { itemId: string; nonce: number } | null;
  onEditRequestHandled?: () => void;
}

export function RestaurantMenuCustomizationView({
  tenant,
  allTenants,
  onSelectTenant,
  platformDomain,
  platformProtocol,
  editRequest,
  onEditRequestHandled,
}: RestaurantMenuCustomizationViewProps) {
  const [categories, setCategories] = useState<string[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [items, setItems] = useState<MenuItem[]>([]);

  // Edit/Create Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);
  const [itemName, setItemName] = useState("");
  const [itemCategory, setItemCategory] = useState("");
  const [itemPrice, setItemPrice] = useState("");
  const [itemDesc, setItemDesc] = useState("");
  const [itemImage, setItemImage] = useState("");
  const [itemImageId, setItemImageId] = useState<string | undefined>(undefined);
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const [itemBadge, setItemBadge] = useState("");
  const [itemDietary, setItemDietary] = useState("");
  const [itemAvailable, setItemAvailable] = useState(true);
  const [itemDiscountType, setItemDiscountType] = useState<DiscountType | "">("");
  const [itemDiscountValue, setItemDiscountValue] = useState("");

  const [loaded, setLoaded] = useState(false);
  const [isSample, setIsSample] = useState(false);
  const [currencySymbol, setCurrencySymbol] = useState("");
  const [error, setError] = useState<string | null>(null);

  // Category modal
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState("");

  // Remove-category dialog: the category, and what happens to its dishes.
  const [removingCategory, setRemovingCategory] = useState<string | null>(null);
  const [removeMode, setRemoveMode] = useState<"move" | "delete">("move");
  const [moveTarget, setMoveTarget] = useState("");

  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Editing stays disabled until the stored menu has loaded, so it can never be overwritten blind.
  useEffect(() => {
    getStoreMenuAction(tenant.slug).then((menu) => {
      if (!menu) {
        setError("Could not load the menu. Check the database connection and reload.");
        return;
      }
      setItems(menu.items);
      setCategories(menu.categories);
      setCurrencySymbol(menu.currencySymbol);
      setIsSample(menu.isSample);
      setLoaded(true);
    });
  }, [tenant.slug]);

  // Every change is written straight to the database, which is what the website reads.
  // The screen only changes once the save has succeeded.
  const persist = async (nextItems: MenuItem[], nextCategories = categories) => {
    setError(null);
    setSaveSuccess(false);
    setIsSaving(true);
    try {
      const result = await saveStoreMenuAction(tenant.slug, { items: nextItems, categories: nextCategories });
      if (!result.success) {
        setError(result.error);
        return false;
      }
      setItems(result.items);
      setCategories(nextCategories);
      setIsSample(false);
      setSaveSuccess(true);
      return true;
    } catch {
      setError("Could not reach the server, so your change was not saved. Try again.");
      return false;
    } finally {
      setIsSaving(false);
    }
  };
  const busy = !loaded || isSaving;

  // Toggle item availability
  const handleToggleAvailability = (id: string) => {
    persist(items.map((item) => (item.id === id ? { ...item, isAvailable: item.isAvailable === false } : item)));
  };

  // Delete item
  const handleDeleteItem = (id: string) => {
    if (confirm("Are you sure you want to delete this menu item?")) {
      persist(items.filter((item) => item.id !== id));
    }
  };

  // Open modal for Create or Edit
  const openItemModal = (item?: MenuItem) => {
    setError(null);
    if (item) {
      setEditingItem(item);
      setItemName(item.name);
      setItemCategory(item.category);
      setItemPrice(item.price.toString());
      setItemDesc(item.description);
      setItemImage(item.image || "");
      setItemImageId(item.imageId);
      setItemBadge(item.badge || "");
      setItemDietary(item.dietary ? item.dietary.join(", ") : "");
      setItemAvailable(item.isAvailable ?? true);
      setItemDiscountType(item.discountType ?? "");
      setItemDiscountValue(item.discountValue?.toString() ?? "");
    } else {
      setEditingItem(null);
      setItemName("");
      setItemCategory(categories[0] || "");
      setItemPrice("");
      setItemDesc("");
      setItemImage("https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80");
      setItemImageId(undefined);
      setItemBadge("");
      setItemDietary("");
      setItemAvailable(true);
      setItemDiscountType("");
      setItemDiscountValue("");
    }
    setIsModalOpen(true);
  };

  // Adjusted during render (not in an effect) so the editor appears with the menu.
  const [openedRequest, setOpenedRequest] = useState(0);
  if (loaded && editRequest && editRequest.nonce !== openedRequest) {
    setOpenedRequest(editRequest.nonce);
    const requested = items.find((item) => item.id === editRequest.itemId);
    // "new" asks for a blank editor.
    if (requested || editRequest.itemId === "new") openItemModal(requested);
  }

  const closeItemModal = () => {
    setIsModalOpen(false);
    onEditRequestHandled?.();
  };

  // Save Item (Create or Update)
  const handleItemSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    const priceNum = parseFloat(itemPrice) || 0;
    const dietaryArr = itemDietary
      .split(",")
      .map((d) => d.trim())
      .filter(Boolean);
    const discount = {
      discountType: itemDiscountType || undefined,
      discountValue: itemDiscountType ? parseFloat(itemDiscountValue) || 0 : undefined,
    };

    const fields = {
      name: itemName,
      category: itemCategory,
      price: priceNum,
      description: itemDesc,
      image: itemImage,
      imageId: itemImageId,
      badge: itemBadge || undefined,
      dietary: dietaryArr.length > 0 ? dietaryArr : undefined,
      isAvailable: itemAvailable,
      ...discount,
    };
    const saved = await persist(
      editingItem
        ? items.map((item) => (item.id === editingItem.id ? { ...item, ...fields } : item))
        : [{ id: "prod-" + Date.now(), ...fields }, ...items]
    );
    // On failure the editor stays open, showing why.
    if (saved) closeItemModal();
  };

  // Add category
  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    const cat = newCategoryName.trim();
    if (busy || !cat || categories.includes(cat)) return;
    if (await persist(items, [...categories, cat])) {
      setSelectedCategory(cat);
      setNewCategoryName("");
      setIsCategoryModalOpen(false);
    }
  };

  // Remove category
  const openRemoveCategory = (cat: string) => {
    setError(null);
    setRemovingCategory(cat);
    const others = categories.filter((c) => c !== cat);
    setRemoveMode(others.length > 0 ? "move" : "delete");
    setMoveTarget(others[0] ?? "");
  };

  const handleRemoveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    const cat = removingCategory;
    if (busy || !cat) return;
    const hasDishes = items.some((item) => item.category === cat);
    if (hasDishes && removeMode === "move" && !moveTarget) return;
    // A category is only removed once no dish uses it, so its dishes are moved or deleted in the same save.
    const nextItems = !hasDishes
      ? items
      : removeMode === "move"
        ? items.map((item) => (item.category === cat ? { ...item, category: moveTarget } : item))
        : items.filter((item) => item.category !== cat);
    if (await persist(nextItems, categories.filter((c) => c !== cat))) {
      if (selectedCategory === cat) setSelectedCategory("All");
      setRemovingCategory(null);
    }
  };

  const removingCount = removingCategory ? items.filter((i) => i.category === removingCategory).length : 0;
  const otherCategories = categories.filter((c) => c !== removingCategory);

  // Filtered items
  const filteredItems = items.filter((item) => {
    const matchesCat =
      selectedCategory === "All" || item.category === selectedCategory;
    const matchesSearch =
      item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.description.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCat && matchesSearch;
  });

  const liveStoreUrl = `${platformProtocol}://${tenant.slug}.${platformDomain}`;

  return (
    <div className="space-y-6 max-w-5xl">
      {/* Top Header & Restaurant Context Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-200 pb-5">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-lime-500 text-black uppercase font-mono">
              MENU CUSTOMIZATION
            </span>
            <span className="text-xs text-zinc-400 font-mono">•</span>
            <span className="text-xs font-semibold text-zinc-700">
              {tenant.name}
            </span>
          </div>
          <h2 className="text-2xl font-extrabold tracking-tight text-zinc-900 flex items-center gap-2">
            <span>Restaurant Menu & Dishes</span>
          </h2>
          <p className="text-xs sm:text-sm text-zinc-600 mt-1">
            Manage your dishes, adjust pricing, toggle availability, and organize food categories.
          </p>
        </div>

        <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
          {/* Restaurant Switcher Dropdown if merchant has multiple stores */}
          {allTenants.length > 1 && (
            <select
              value={tenant.id}
              onChange={(e) => {
                const found = allTenants.find((t) => t.id === e.target.value);
                if (found) onSelectTenant(found);
              }}
              className="px-3 py-1.5 rounded-lg border border-zinc-200 bg-white text-xs font-semibold text-zinc-800 shadow-2xs focus:outline-none focus:border-lime-500"
            >
              {allTenants.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          )}

          <a
            href={liveStoreUrl}
            target="_blank"
            rel="noreferrer"
            className="px-3 py-1.5 rounded-lg border border-zinc-200 bg-white hover:bg-zinc-50 text-xs font-semibold text-zinc-800 transition-colors flex items-center gap-1.5 shadow-2xs"
          >
            <span>Live Store</span>
            <ExternalLink className="w-3.5 h-3.5 text-lime-700" />
          </a>

          <span role="status" className="flex items-center gap-1.5 text-xs font-semibold text-zinc-500">
            {isSaving ? (
              "Saving…"
            ) : saveSuccess ? (
              <>
                <Check className="w-3.5 h-3.5 text-lime-700" />
                Saved to your website
              </>
            ) : null}
          </span>
        </div>
      </div>

      {error && (
        <div role="alert" className="p-3 text-xs rounded-lg bg-red-50 border border-red-200 text-red-700">
          {error}
        </div>
      )}
      {isSample && (
        <div className="p-3 text-xs rounded-lg bg-amber-50 border border-amber-200 text-amber-800">
          These are sample dishes, shown on your website for now. Your first change saves this list as your own menu, so delete the ones you do not sell.
        </div>
      )}

      {/* Metrics Row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="p-3.5 rounded-xl border border-zinc-200 bg-white shadow-2xs">
          <span className="text-[10px] uppercase font-mono text-zinc-500">
            Total Dishes
          </span>
          <p className="text-xl font-bold font-mono text-zinc-900 mt-0.5">
            {items.length}
          </p>
        </div>

        <div className="p-3.5 rounded-xl border border-zinc-200 bg-white shadow-2xs">
          <span className="text-[10px] uppercase font-mono text-zinc-500">
            Active Categories
          </span>
          <p className="text-xl font-bold font-mono text-zinc-900 mt-0.5">
            {categories.length}
          </p>
        </div>

        <div className="p-3.5 rounded-xl border border-zinc-200 bg-white shadow-2xs">
          <span className="text-[10px] uppercase font-mono text-zinc-500">
            In Stock
          </span>
          <p className="text-xl font-bold font-mono text-lime-700 mt-0.5">
            {items.filter((i) => i.isAvailable !== false).length}
          </p>
        </div>

        <div className="p-3.5 rounded-xl border border-zinc-200 bg-white shadow-2xs">
          <span className="text-[10px] uppercase font-mono text-zinc-500">
            Sold Out
          </span>
          <p className="text-xl font-bold font-mono text-zinc-400 mt-0.5">
            {items.filter((i) => i.isAvailable === false).length}
          </p>
        </div>
      </div>

      {/* Controls: Search, Category Filters, and Add Dish Button */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          {/* Search bar */}
          <div className="relative flex-1 max-w-sm">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search dishes by name or ingredients..."
              className="w-full pl-9 pr-3 py-1.5 rounded-lg bg-white border border-zinc-200 text-xs text-zinc-900 placeholder-zinc-400 focus:outline-none focus:border-lime-500 shadow-2xs"
            />
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsCategoryModalOpen(true)}
              disabled={busy}
              className="px-3 py-1.5 rounded-lg border border-zinc-200 bg-white hover:bg-zinc-50 text-xs font-semibold text-zinc-700 transition-colors flex items-center gap-1.5 shadow-2xs cursor-pointer"
            >
              <Tag className="w-3.5 h-3.5 text-zinc-500" />
              <span>+ Category</span>
            </button>

            <button
              type="button"
              onClick={() => openItemModal()}
              disabled={busy}
              className="px-3.5 py-1.5 rounded-lg bg-lime-500 hover:bg-lime-400 text-black font-bold text-xs transition-colors flex items-center gap-1.5 shadow-xs cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Dish</span>
            </button>
          </div>
        </div>

        {/* Category Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
          <button
            type="button"
            onClick={() => setSelectedCategory("All")}
            className={`px-3 py-1 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
              selectedCategory === "All"
                ? "bg-zinc-900 text-white"
                : "bg-white border border-zinc-200 text-zinc-600 hover:bg-zinc-50"
            }`}
          >
            All Items ({items.length})
          </button>
          {categories.map((cat) => {
            const count = items.filter((i) => i.category === cat).length;
            const isSelected = selectedCategory === cat;
            return (
              <span
                key={cat}
                className={`inline-flex shrink-0 items-center rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                  isSelected
                    ? "bg-zinc-900 text-white"
                    : "bg-white border border-zinc-200 text-zinc-600 hover:bg-zinc-50"
                }`}
              >
                <button
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className="py-1 pl-3 pr-1.5 cursor-pointer"
                >
                  {cat} ({count})
                </button>
                <button
                  type="button"
                  onClick={() => openRemoveCategory(cat)}
                  disabled={busy}
                  aria-label={`Remove category ${cat}`}
                  title="Remove category"
                  className={`mr-1 rounded p-0.5 cursor-pointer transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
                    isSelected ? "text-zinc-400 hover:bg-white/15 hover:text-white" : "text-zinc-400 hover:bg-red-50 hover:text-red-600"
                  }`}
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            );
          })}
        </div>
      </div>

      {/* Dishes Grid */}
      {filteredItems.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-zinc-300 bg-white p-10 text-center space-y-3">
          <div className="w-10 h-10 rounded-full bg-zinc-100 flex items-center justify-center text-zinc-400 mx-auto">
            <Utensils className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-semibold text-zinc-800">
              No dishes found matching your criteria
            </p>
            <p className="text-[11px] text-zinc-500 mt-0.5">
              Add your first dish to this category or adjust your search filter.
            </p>
          </div>
          <button
            type="button"
            onClick={() => openItemModal()}
            disabled={busy}
            className="px-3.5 py-1.5 rounded-lg bg-lime-500 hover:bg-lime-400 text-black font-bold text-xs transition-colors inline-flex items-center gap-1.5 cursor-pointer shadow-xs"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add New Dish</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {filteredItems.map((item) => {
            const isAvail = item.isAvailable !== false;
            return (
              <div
                key={item.id}
                className={`rounded-2xl border bg-white p-3.5 sm:p-4 transition-all shadow-xs flex flex-col justify-between ${
                  isAvail ? "border-zinc-200 hover:border-zinc-300" : "border-zinc-200 opacity-60 bg-zinc-50/70"
                }`}
              >
                <div>
                  <div className="flex gap-3 items-start">
                    {/* Dish Image */}
                    {item.image ? (
                      <img
                        src={imageUrl(item.image, 128)}
                        alt={item.name}
                        className="w-16 h-16 rounded-xl object-cover border border-zinc-200 flex-shrink-0 bg-zinc-100"
                      />
                    ) : (
                      <div className="w-16 h-16 rounded-xl bg-zinc-100 border border-zinc-200 flex items-center justify-center text-zinc-400 flex-shrink-0">
                        <Utensils className="w-5 h-5" />
                      </div>
                    )}

                    {/* Dish Info */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-1">
                        <h4 className="text-xs sm:text-sm font-bold text-zinc-900 truncate">
                          {item.name}
                        </h4>
                        <span className="font-mono font-bold text-xs sm:text-sm text-lime-700 flex-shrink-0">
                          {currencySymbol} {item.price.toFixed(2)}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                        <span className="px-1.5 py-0.2 rounded text-[9px] font-semibold bg-zinc-100 border border-zinc-200 text-zinc-700">
                          {item.category}
                        </span>

                        {item.discountType && (
                          <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-red-50 border border-red-200 text-red-700">
                            {item.discountType === "percentage"
                              ? `${item.discountValue}% off`
                              : `${currencySymbol} ${item.discountValue} off`}
                          </span>
                        )}

                        {item.badge && (
                          <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-lime-100 border border-lime-300 text-lime-800">
                            {item.badge}
                          </span>
                        )}

                        {item.dietary?.map((tag) => (
                          <span
                            key={tag}
                            className="px-1.5 py-0.2 rounded text-[9px] font-medium bg-amber-50 border border-amber-200 text-amber-800"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>

                      <p className="text-[11px] text-zinc-500 line-clamp-2 mt-1.5">
                        {item.description}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Card Bottom Controls */}
                <div className="flex items-center justify-between pt-3 mt-3 border-t border-zinc-100">
                  {/* Availability Toggle */}
                  <button
                    type="button"
                    onClick={() => handleToggleAvailability(item.id)}
                    disabled={busy}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-semibold transition-colors cursor-pointer ${
                      isAvail
                        ? "bg-lime-50 text-lime-800 border border-lime-200 hover:bg-lime-100"
                        : "bg-zinc-100 text-zinc-600 border border-zinc-200 hover:bg-zinc-200"
                    }`}
                  >
                    {isAvail ? (
                      <>
                        <Eye className="w-3 h-3 text-lime-600" />
                        <span>In Stock</span>
                      </>
                    ) : (
                      <>
                        <EyeOff className="w-3 h-3 text-zinc-400" />
                        <span>Sold Out</span>
                      </>
                    )}
                  </button>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openItemModal(item)}
                      disabled={busy}
                      title="Edit dish"
                      className="p-1.5 rounded-lg border border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-600 hover:text-zinc-900 transition-colors cursor-pointer"
                    >
                      <Edit2 className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteItem(item.id)}
                      disabled={busy}
                      title="Delete dish"
                      className="p-1.5 rounded-lg border border-zinc-200 bg-white hover:bg-red-50 text-zinc-400 hover:text-red-600 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add / Edit Dish Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl border border-zinc-200 bg-white p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-zinc-100 pb-3">
              <div className="flex items-center gap-2">
                <Utensils className="w-4 h-4 text-lime-600" />
                <h3 className="text-sm font-bold text-zinc-900">
                  {editingItem ? "Edit Menu Item" : "Add New Menu Item"}
                </h3>
              </div>
              <button
                type="button"
                onClick={closeItemModal}
                className="text-zinc-400 hover:text-zinc-700 text-xs cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleItemSubmit} className="space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-zinc-700 mb-1">
                    Dish Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={itemName}
                    onChange={(e) => setItemName(e.target.value)}
                    placeholder="e.g. Truffle Burrata Pizza"
                    className="w-full px-3 py-1.5 rounded-lg bg-white border border-zinc-300 text-xs text-zinc-900 focus:outline-none focus:border-lime-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">
                    Price ({currencySymbol}) *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={itemPrice}
                    onChange={(e) => setItemPrice(e.target.value)}
                    placeholder="18.50"
                    className="w-full px-3 py-1.5 rounded-lg bg-white border border-zinc-300 text-xs text-zinc-900 focus:outline-none focus:border-lime-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="discount-type" className="block text-xs font-medium text-zinc-700 mb-1">
                    Discount (Optional)
                  </label>
                  <select
                    id="discount-type"
                    value={itemDiscountType}
                    onChange={(e) => setItemDiscountType(e.target.value as DiscountType | "")}
                    className="w-full px-3 py-1.5 rounded-lg bg-white border border-zinc-300 text-xs text-zinc-900 focus:outline-none focus:border-lime-500"
                  >
                    <option value="">No discount</option>
                    <option value="percentage">Percentage off</option>
                    <option value="fixed">Fixed amount off</option>
                  </select>
                </div>

                {itemDiscountType && (
                  <div>
                    <label htmlFor="discount-value" className="block text-xs font-medium text-zinc-700 mb-1">
                      {itemDiscountType === "percentage" ? "Percent off *" : `Amount off (${currencySymbol}) *`}
                    </label>
                    <input
                      id="discount-value"
                      type="number"
                      step="0.01"
                      min="0.01"
                      max={itemDiscountType === "percentage" ? 100 : itemPrice || undefined}
                      required
                      value={itemDiscountValue}
                      onChange={(e) => setItemDiscountValue(e.target.value)}
                      className="w-full px-3 py-1.5 rounded-lg bg-white border border-zinc-300 text-xs text-zinc-900 focus:outline-none focus:border-lime-500"
                    />
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">
                    Category
                  </label>
                  <select
                    value={itemCategory}
                    onChange={(e) => setItemCategory(e.target.value)}
                    className="w-full px-3 py-1.5 rounded-lg bg-white border border-zinc-300 text-xs text-zinc-900 focus:outline-none focus:border-lime-500"
                  >
                    {categories.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">
                    Highlight Badge (Optional)
                  </label>
                  <input
                    type="text"
                    value={itemBadge}
                    onChange={(e) => setItemBadge(e.target.value)}
                    placeholder="e.g. Chef's Pick, New, Bestseller"
                    className="w-full px-3 py-1.5 rounded-lg bg-white border border-zinc-300 text-xs text-zinc-900 focus:outline-none focus:border-lime-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={itemDesc}
                  onChange={(e) => setItemDesc(e.target.value)}
                  placeholder="Ingredients, preparation, flavor notes..."
                  className="w-full px-3 py-1.5 rounded-lg bg-white border border-zinc-300 text-xs text-zinc-900 focus:outline-none focus:border-lime-500"
                />
              </div>

              <div>
                <span className="block text-xs font-medium text-zinc-700 mb-1">Picture</span>
                <div className="flex items-center gap-3">
                  {itemImage ? (
                    <img
                      src={imageUrl(itemImage, 128)}
                      alt=""
                      className="w-16 h-16 rounded-xl object-cover border border-zinc-200 bg-zinc-100 flex-shrink-0"
                    />
                  ) : (
                    <div className="w-16 h-16 rounded-xl bg-zinc-100 border border-zinc-200 flex items-center justify-center text-zinc-400 flex-shrink-0">
                      <Utensils className="w-5 h-5" />
                    </div>
                  )}
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <button
                      type="button"
                      onClick={() => setIsPickerOpen(true)}
                      className="px-3 py-1.5 rounded-lg border border-zinc-300 bg-white text-xs font-semibold text-zinc-800 hover:bg-zinc-50 cursor-pointer"
                    >
                      Choose from library
                    </button>
                    <input
                      type="url"
                      aria-label="Or paste an image address"
                      // A library picture is shown by its ID, so its address is not edited here.
                      value={itemImageId ? "" : itemImage}
                      onChange={(e) => {
                        setItemImage(e.target.value);
                        setItemImageId(undefined);
                      }}
                      placeholder={itemImageId ? "Using a library picture" : "Or paste an image address"}
                      className="w-full px-3 py-1.5 rounded-lg bg-white border border-zinc-300 text-xs text-zinc-900 focus:outline-none focus:border-lime-500"
                    />
                  </div>
                </div>
              </div>

              <div>
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">
                    Dietary Tags (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={itemDietary}
                    onChange={(e) => setItemDietary(e.target.value)}
                    placeholder="e.g. Vegetarian, Spicy, Gluten Free"
                    className="w-full px-3 py-1.5 rounded-lg bg-white border border-zinc-300 text-xs text-zinc-900 focus:outline-none focus:border-lime-500"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="avail-chk"
                  checked={itemAvailable}
                  onChange={(e) => setItemAvailable(e.target.checked)}
                  className="w-4 h-4 accent-lime-600 rounded cursor-pointer"
                />
                <label htmlFor="avail-chk" className="text-xs font-medium text-zinc-700 cursor-pointer">
                  Available in restaurant menu
                </label>
              </div>

              {error && (
                <p role="alert" className="text-xs text-red-700">{error}</p>
              )}

              <div className="flex justify-end gap-2 pt-3 border-t border-zinc-100">
                <button
                  type="button"
                  onClick={closeItemModal}
                  className="px-3 py-1.5 rounded-lg border border-zinc-300 bg-white text-xs text-zinc-700 hover:bg-zinc-50 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-4 py-1.5 rounded-lg bg-lime-500 hover:bg-lime-400 text-black font-bold text-xs transition-colors cursor-pointer shadow-xs disabled:opacity-50"
                >
                  {isSaving ? "Saving…" : editingItem ? "Update Dish" : "Add Dish"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {isModalOpen && isPickerOpen && (
        <ImagePicker
          slug={tenant.slug}
          selectedId={itemImageId}
          onSelect={(image) => {
            setItemImage(image.url);
            setItemImageId(image.id);
            setIsPickerOpen(false);
          }}
          onClose={() => setIsPickerOpen(false)}
        />
      )}

      {/* Add Category Modal */}
      {isCategoryModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-2xl border border-zinc-200 bg-white p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-zinc-100 pb-3">
              <h3 className="text-sm font-bold text-zinc-900">Add Menu Category</h3>
              <button
                type="button"
                onClick={() => setIsCategoryModalOpen(false)}
                className="text-zinc-400 hover:text-zinc-700 text-xs cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleAddCategory} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">
                  Category Name
                </label>
                <input
                  type="text"
                  required
                  autoFocus
                  value={newCategoryName}
                  onChange={(e) => setNewCategoryName(e.target.value)}
                  placeholder="e.g. Artisan Sides, Wood-Fired Bowls"
                  className="w-full px-3 py-1.5 rounded-lg bg-white border border-zinc-300 text-xs text-zinc-900 focus:outline-none focus:border-lime-500"
                />
              </div>

              {error && (
                <p role="alert" className="text-xs text-red-700">{error}</p>
              )}

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsCategoryModalOpen(false)}
                  className="px-3 py-1.5 rounded-lg border border-zinc-300 bg-white text-xs text-zinc-700 hover:bg-zinc-50 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-4 py-1.5 rounded-lg bg-lime-500 hover:bg-lime-400 text-black font-bold text-xs transition-colors cursor-pointer shadow-xs disabled:opacity-50"
                >
                  {isSaving ? "Saving…" : "Create Category"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Remove Category Modal */}
      {removingCategory && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="remove-category-title"
            className="w-full max-w-sm rounded-2xl border border-zinc-200 bg-white p-5 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-zinc-100 pb-3">
              <h3 id="remove-category-title" className="text-sm font-bold text-zinc-900">
                Remove “{removingCategory}”?
              </h3>
              <button
                type="button"
                onClick={() => setRemovingCategory(null)}
                aria-label="Close"
                className="text-zinc-400 hover:text-zinc-700 text-xs cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleRemoveCategory} className="space-y-4">
              {removingCount === 0 ? (
                <p className="text-xs text-zinc-600">
                  This category has no dishes. It will disappear from your menu and your website.
                </p>
              ) : (
                <fieldset className="space-y-2.5">
                  <legend className="mb-2 text-xs text-zinc-600">
                    It has {removingCount} {removingCount === 1 ? "dish" : "dishes"}. What should happen to{" "}
                    {removingCount === 1 ? "it" : "them"}?
                  </legend>
                  {otherCategories.length > 0 && (
                    <label className={`flex items-start gap-2.5 rounded-lg border p-3 text-xs cursor-pointer ${removeMode === "move" ? "border-lime-500 bg-lime-50/60" : "border-zinc-200"}`}>
                      <input
                        type="radio"
                        name="remove-mode"
                        checked={removeMode === "move"}
                        onChange={() => setRemoveMode("move")}
                        className="mt-0.5 accent-lime-600"
                      />
                      <span className="flex-1 space-y-2">
                        <span className="block font-semibold text-zinc-900">Move them to another category</span>
                        <select
                          value={moveTarget}
                          onChange={(e) => {
                            setMoveTarget(e.target.value);
                            setRemoveMode("move");
                          }}
                          aria-label="Category to move the dishes to"
                          className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-zinc-300 text-xs text-zinc-900 focus:outline-none focus:border-lime-500"
                        >
                          {otherCategories.map((c) => (
                            <option key={c} value={c}>
                              {c}
                            </option>
                          ))}
                        </select>
                      </span>
                    </label>
                  )}
                  <label className={`flex items-start gap-2.5 rounded-lg border p-3 text-xs cursor-pointer ${removeMode === "delete" ? "border-red-300 bg-red-50/60" : "border-zinc-200"}`}>
                    <input
                      type="radio"
                      name="remove-mode"
                      checked={removeMode === "delete"}
                      onChange={() => setRemoveMode("delete")}
                      className="mt-0.5 accent-red-600"
                    />
                    <span>
                      <span className="block font-semibold text-zinc-900">Delete the dishes too</span>
                      <span className="block text-zinc-500">Dishes on past orders stay in your order history.</span>
                    </span>
                  </label>
                </fieldset>
              )}

              {error && (
                <p role="alert" className="text-xs text-red-700">{error}</p>
              )}

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRemovingCategory(null)}
                  className="px-3 py-1.5 rounded-lg border border-zinc-300 bg-white text-xs text-zinc-700 hover:bg-zinc-50 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-4 py-1.5 rounded-lg bg-red-600 hover:bg-red-500 text-white font-bold text-xs transition-colors cursor-pointer shadow-xs disabled:opacity-50"
                >
                  {isSaving
                    ? "Removing…"
                    : removingCount > 0 && removeMode === "delete"
                      ? `Remove category and ${removingCount} ${removingCount === 1 ? "dish" : "dishes"}`
                      : "Remove category"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
