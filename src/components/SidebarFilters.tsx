"use client";

import { Product } from "@/types";
import { X, Filter, CheckSquare, Square, RefreshCw } from "lucide-react";

interface SidebarFiltersProps {
  products: Product[];
  selectedCategories: string[];
  setSelectedCategories: (categories: string[]) => void;
  selectedSubcategory: string | null;
  setSelectedSubcategory: (subcategory: string | null) => void;
  mobileOpen: boolean;
  setMobileOpen: (open: boolean) => void;
}

export default function SidebarFilters({
  products,
  selectedCategories,
  setSelectedCategories,
  selectedSubcategory,
  setSelectedSubcategory,
  mobileOpen,
  setMobileOpen,
}: SidebarFiltersProps) {
  // Count items per category dynamically based on the current full list
  const categoryCounts = products.reduce((acc, curr) => {
    acc[curr.categoria] = (acc[curr.categoria] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const subcategoryCounts = products.reduce((acc, curr) => {
    // Only count subcategories for categories that are selected (or all if none are selected)
    if (selectedCategories.length === 0 || selectedCategories.includes(curr.categoria)) {
      acc[curr.subcategoria] = (acc[curr.subcategoria] || 0) + 1;
    }
    return acc;
  }, {} as Record<string, number>);

  const uniqueCategories = Array.from(new Set(products.map((p) => p.categoria))).sort();
  
  // List subcategories that belong to the currently selected categories (or all if none selected)
  const uniqueSubcategories = Array.from(
    new Set(
      products
        .filter((p) => selectedCategories.length === 0 || selectedCategories.includes(p.categoria))
        .map((p) => p.subcategoria)
    )
  ).sort();

  const handleCategoryToggle = (category: string) => {
    if (selectedCategories.includes(category)) {
      setSelectedCategories(selectedCategories.filter((c) => c !== category));
    } else {
      setSelectedCategories([...selectedCategories, category]);
    }
    // Reset subcategory filter when toggling category
    setSelectedSubcategory(null);
  };

  const handleResetFilters = () => {
    setSelectedCategories([]);
    setSelectedSubcategory(null);
  };

  const FilterContent = () => (
    <div className="flex flex-col gap-8">
      {/* Active Filters Header */}
      <div className="flex items-center justify-between pb-4 border-b border-white/10">
        <div className="flex items-center gap-2">
          <Filter className="w-5 h-5 text-brand-yellow" />
          <h3 className="text-lg font-bold text-white tracking-wide">Filtros</h3>
        </div>
        {(selectedCategories.length > 0 || selectedSubcategory) && (
          <button
            onClick={handleResetFilters}
            className="flex items-center gap-1 text-xs text-brand-yellow hover:text-white transition-colors duration-200"
          >
            <RefreshCw className="w-3 h-3" />
            Limpiar
          </button>
        )}
      </div>

      {/* Category Checkboxes */}
      <div>
        <h4 className="text-sm font-semibold text-slate-300 uppercase tracking-wider mb-4">
          Categorías
        </h4>
        <div className="flex flex-col gap-3">
          {uniqueCategories.map((category) => {
            const isChecked = selectedCategories.includes(category);
            const count = categoryCounts[category] || 0;
            return (
              <button
                key={category}
                onClick={() => handleCategoryToggle(category)}
                className="flex items-center justify-between text-left group text-sm text-gray-300 hover:text-white transition-colors duration-150"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  {isChecked ? (
                    <CheckSquare className="w-4 h-4 text-brand-yellow flex-shrink-0" />
                  ) : (
                    <Square className="w-4 h-4 text-slate-500 group-hover:text-slate-400 flex-shrink-0" />
                  )}
                  <span className="truncate">{category}</span>
                </div>
                <span className="text-xs text-slate-500 px-2 py-0.5 bg-white/5 rounded-full">
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Subcategory List */}
      {uniqueSubcategories.length > 0 && (
        <div>
          <h4 className="text-sm font-semibold text-slate-300 uppercase tracking-wider mb-4">
            Subcategorías
          </h4>
          <div className="flex flex-col gap-2">
            <button
              onClick={() => setSelectedSubcategory(null)}
              className={`text-left text-sm py-1.5 px-3 rounded-lg transition-all duration-200 ${
                selectedSubcategory === null
                  ? "bg-brand-yellow text-brand-bg font-semibold"
                  : "text-gray-300 hover:bg-white/5 hover:text-white"
              }`}
            >
              Todas las subcategorías
            </button>
            {uniqueSubcategories.map((subcat) => {
              const isActive = selectedSubcategory === subcat;
              const count = subcategoryCounts[subcat] || 0;
              return (
                <button
                  key={subcat}
                  onClick={() => setSelectedSubcategory(subcat)}
                  className={`flex items-center justify-between text-left text-sm py-1.5 px-3 rounded-lg transition-all duration-200 ${
                    isActive
                      ? "bg-brand-blue text-white font-semibold"
                      : "text-gray-300 hover:bg-white/5 hover:text-white"
                  }`}
                >
                  <span className="truncate mr-2">{subcat}</span>
                  <span
                    className={`text-[10px] px-1.5 py-0.5 rounded-full ${
                      isActive ? "bg-white/20 text-white" : "bg-white/5 text-slate-500"
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar (visible on larger screens) */}
      <div className="hidden lg:block w-72 flex-shrink-0 glass p-6 rounded-2xl h-fit border border-white/5">
        <FilterContent />
      </div>

      {/* Mobile Drawer (visible on mobile only) */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          {/* Overlay backdrop */}
          <div
            onClick={() => setMobileOpen(false)}
            className="fixed inset-0 bg-brand-bg/90 backdrop-blur-sm"
          />
          {/* Drawer menu panel */}
          <div className="fixed inset-y-0 left-0 w-80 bg-brand-bg border-r border-white/10 p-6 z-50 flex flex-col justify-between overflow-y-auto">
            <div>
              <div className="flex justify-end mb-4">
                <button
                  onClick={() => setMobileOpen(false)}
                  className="p-2 rounded-full bg-white/5 hover:bg-white/10 text-white"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <FilterContent />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
