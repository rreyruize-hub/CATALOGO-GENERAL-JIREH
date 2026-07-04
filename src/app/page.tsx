"use client";

import { useState, useMemo } from "react";
import productsData from "@/data/products.json";
import { Product } from "@/types";
import Hero from "@/components/Hero";
import SidebarFilters from "@/components/SidebarFilters";
import ProductCard from "@/components/ProductCard";
import ProductModal from "@/components/ProductModal";
import { Search, SlidersHorizontal, PackageOpen, Grid3X3 } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";

export default function Home() {
  const allProducts = productsData as Product[];

  // Search & Filter States
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [selectedSubcategory, setSelectedSubcategory] = useState<string | null>(null);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  // Detail Modal State
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

  // Pagination state (Lazy load / load more)
  const [visibleCount, setVisibleCount] = useState(12);

  // Filter products based on search and selected categories
  const filteredProducts = useMemo(() => {
    return allProducts.filter((product) => {
      // 1. Search term match
      const query = searchTerm.toLowerCase().trim();
      const matchesSearch =
        query === "" ||
        product.nombre.toLowerCase().includes(query) ||
        product.categoria.toLowerCase().includes(query) ||
        product.descripcion.toLowerCase().includes(query) ||
        product.etiquetas.some((tag) => tag.toLowerCase().includes(query));

      // 2. Category selection match (OR relationship among categories)
      const matchesCategory =
        selectedCategories.length === 0 ||
        selectedCategories.includes(product.categoria);

      // 3. Subcategory match
      const matchesSubcategory =
        selectedSubcategory === null ||
        product.subcategoria === selectedSubcategory;

      return matchesSearch && matchesCategory && matchesSubcategory;
    });
  }, [allProducts, searchTerm, selectedCategories, selectedSubcategory]);

  // Reset pagination when filter changes
  useMemo(() => {
    setVisibleCount(12);
  }, [searchTerm, selectedCategories, selectedSubcategory]);

  const visibleProducts = useMemo(() => {
    return filteredProducts.slice(0, visibleCount);
  }, [filteredProducts, visibleCount]);

  const handleLoadMore = () => {
    setVisibleCount((prev) => prev + 12);
  };

  // Structured Data (JSON-LD) for SEO
  const structuredData = useMemo(() => {
    return {
      "@context": "https://schema.org",
      "@type": "ItemList",
      "itemListElement": filteredProducts.slice(0, 20).map((product, index) => ({
        "@type": "ListItem",
        "position": index + 1,
        "item": {
          "@type": "Product",
          "name": product.nombre,
          "image": `https://catalogo-inteligente.example.com${product.imagen}`,
          "description": product.descripcion,
          "category": product.categoria,
          "color": product.color,
          "sku": product.id,
        },
      })),
    };
  }, [filteredProducts]);

  return (
    <main className="flex-grow flex flex-col min-h-screen">
      {/* JSON-LD Structured Data */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />

      {/* Elegant Background Grid & Blur circles */}
      <div className="fixed inset-0 pointer-events-none z-0">
        <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.015)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.015)_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)]" />
        <div className="absolute top-0 right-0 w-[40vw] h-[40vw] bg-indigo-600/5 rounded-full blur-[120px] translate-x-1/3 -translate-y-1/3" />
        <div className="absolute bottom-0 left-0 w-[50vw] h-[50vw] bg-blue-500/5 rounded-full blur-[150px] -translate-x-1/3 translate-y-1/3" />
      </div>

      {/* Hero Section */}
      <Hero />

      {/* Catalog & Search Section */}
      <section
        id="catalogo-seccion"
        className="relative z-10 flex-grow px-4 sm:px-6 lg:px-8 py-16 sm:py-24 max-w-7xl mx-auto w-full flex flex-col gap-8 scroll-mt-6"
      >
        {/* Sticky Search & Actions Bar */}
        <div className="sticky top-4 z-30 glass p-4 rounded-2xl flex flex-col md:flex-row gap-4 items-center justify-between border border-white/10 shadow-lg">
          <div className="relative w-full md:max-w-md">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              placeholder="Buscar por nombre, categoría, etiquetas..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-12 pr-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:border-brand-yellow focus:ring-1 focus:ring-brand-yellow transition-all duration-200 text-sm"
            />
          </div>

          <div className="flex w-full md:w-auto items-center justify-between gap-4">
            {/* Found Products Counter */}
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-400 tracking-wider uppercase">
              <Grid3X3 className="w-4 h-4 text-brand-yellow" />
              <span>
                {filteredProducts.length}{" "}
                {filteredProducts.length === 1 ? "producto" : "productos"}
              </span>
            </div>

            {/* Mobile Filter Toggle Button */}
            <button
              onClick={() => setMobileFiltersOpen(true)}
              className="lg:hidden flex items-center gap-2 px-4 py-2.5 bg-white/5 border border-white/10 hover:border-brand-yellow text-white rounded-xl text-sm font-semibold transition-all duration-200"
            >
              <SlidersHorizontal className="w-4 h-4 text-brand-yellow" />
              Filtros
            </button>
          </div>
        </div>

        {/* Main Layout: Filters sidebar + Products grid */}
        <div className="flex flex-col lg:flex-row gap-8 items-start">
          {/* Side Filters (Collapsible on mobile, fixed on desktop) */}
          <SidebarFilters
            products={allProducts}
            selectedCategories={selectedCategories}
            setSelectedCategories={setSelectedCategories}
            selectedSubcategory={selectedSubcategory}
            setSelectedSubcategory={setSelectedSubcategory}
            mobileOpen={mobileFiltersOpen}
            setMobileOpen={setMobileFiltersOpen}
          />

          {/* Products Catalog Display Area */}
          <div className="flex-grow w-full">
            {filteredProducts.length === 0 ? (
              // Empty State
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="flex flex-col items-center justify-center py-20 text-center glass rounded-2xl p-8 border border-white/5"
              >
                <PackageOpen className="w-16 h-16 text-slate-500 mb-4 stroke-1 animate-pulse" />
                <h3 className="text-xl font-bold text-white mb-2">
                  No se encontraron productos
                </h3>
                <p className="text-slate-400 max-w-sm text-sm">
                  Intenta buscar con otros términos o modificar los filtros de categoría seleccionados.
                </p>
              </motion.div>
            ) : (
              // Grid list of products
              <div className="flex flex-col gap-10">
                <motion.div
                  layout
                  className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6"
                >
                  <AnimatePresence mode="popLayout">
                    {visibleProducts.map((product) => (
                      <ProductCard
                        key={product.id}
                        product={product}
                        onViewDetails={setSelectedProduct}
                      />
                    ))}
                  </AnimatePresence>
                </motion.div>

                {/* Lazy Load / Load More Trigger Button */}
                {filteredProducts.length > visibleCount && (
                  <div className="flex justify-center pt-4">
                    <button
                      onClick={handleLoadMore}
                      className="px-8 py-3.5 border border-white/10 hover:border-brand-yellow hover:text-brand-bg hover:bg-brand-yellow text-white rounded-xl font-semibold text-sm transition-all duration-300 shadow-md active:scale-95"
                    >
                      Cargar más productos
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Elegant Detail Modal (Client Side Popup) */}
      <ProductModal
        product={selectedProduct}
        allProducts={allProducts}
        onClose={() => setSelectedProduct(null)}
        onSelectProduct={setSelectedProduct}
      />

      {/* Footer */}
      <footer className="mt-auto py-8 border-t border-white/5 bg-brand-bg/50 backdrop-blur-sm relative z-10">
        <div className="max-w-7xl mx-auto px-4 text-center text-xs text-slate-500 font-medium">
          <p>© {new Date().getFullYear()} Catálogo Inteligente. Todos los derechos reservados.</p>
          <p className="mt-1.5 text-[10px] text-slate-600 uppercase tracking-widest">
            Desarrollado con Visión Artificial y Next.js
          </p>
        </div>
      </footer>
    </main>
  );
}
