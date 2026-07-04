"use client";

import Image from "next/image";
import { motion } from "framer-motion";
import { Product } from "@/types";
import { ArrowRight } from "lucide-react";

interface ProductCardProps {
  product: Product;
  onViewDetails: (product: Product) => void;
}

export default function ProductCard({ product, onViewDetails }: ProductCardProps) {
  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{ duration: 0.4 }}
      className="group flex flex-col h-full bg-white rounded-2xl overflow-hidden shadow-md hover:shadow-2xl transition-all duration-300 hover:-translate-y-1.5 border border-slate-100"
    >
      {/* Product Image — object-contain so nothing gets cropped */}
      <div
        className="relative w-full bg-white cursor-pointer overflow-hidden"
        style={{ paddingBottom: "75%" /* 4:3 ratio */ }}
        onClick={() => onViewDetails(product)}
      >
        <div className="absolute inset-3">
          <Image
            src={product.imagen}
            alt={product.nombre}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            className="object-contain transition-transform duration-500 group-hover:scale-105"
            loading="lazy"
          />
        </div>
        {/* Category badge */}
        <div className="absolute top-3 left-3 bg-brand-blue/90 backdrop-blur-sm text-white text-[10px] uppercase font-bold tracking-wider px-2.5 py-1 rounded-full z-10">
          {product.tipo}
        </div>
      </div>

      {/* Divider */}
      <div className="h-px bg-slate-100 mx-4" />

      {/* Product Details */}
      <div className="flex flex-col flex-grow p-5">
        <span className="text-[11px] font-bold text-brand-blue uppercase tracking-wider mb-1.5">
          {product.categoria}
        </span>
        <h3
          className="text-base font-bold text-brand-text-dark line-clamp-2 group-hover:text-brand-blue transition-colors duration-200 cursor-pointer leading-snug"
          onClick={() => onViewDetails(product)}
        >
          {product.nombre}
        </h3>
        <p className="mt-2 text-xs text-brand-text-muted line-clamp-2 leading-relaxed flex-grow">
          {product.descripcion}
        </p>

        {/* Action Button */}
        <div className="mt-4 pt-4 border-t border-slate-100">
          <button
            onClick={() => onViewDetails(product)}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-brand-blue text-white font-semibold text-sm transition-all duration-300 hover:bg-brand-yellow hover:text-brand-bg hover:shadow-md active:scale-95"
          >
            Ver producto
            <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
          </button>
        </div>
      </div>
    </motion.div>
  );
}
