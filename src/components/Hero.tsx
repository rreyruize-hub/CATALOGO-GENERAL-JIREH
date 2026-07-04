"use client";

import { motion } from "framer-motion";
import { ArrowDown } from "lucide-react";

export default function Hero() {
  const handleScrollToCatalog = () => {
    const catalogElement = document.getElementById("catalogo-seccion");
    if (catalogElement) {
      catalogElement.scrollIntoView({ behavior: "smooth" });
    }
  };

  return (
    <section className="relative min-h-screen flex flex-col items-center justify-center overflow-hidden bg-brand-bg px-4 py-20">
      {/* Decorative gradient glow behind the hero */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-gradient-to-tr from-blue-500/20 via-cyan-400/10 to-indigo-600/5 rounded-full blur-[100px] pointer-events-none" />
      <div className="absolute bottom-10 left-10 w-[300px] h-[300px] bg-blue-600/5 rounded-full blur-[80px] pointer-events-none" />

      <div className="relative z-10 max-w-4xl text-center flex flex-col items-center">
        {/* Subtle premium tag */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/5 border border-white/10 text-xs font-medium tracking-wide text-gray-300 uppercase mb-8 backdrop-blur-sm"
        >
          <span className="w-1.5 h-1.5 rounded-full bg-brand-yellow animate-pulse" />
          Tecnología de Visión Artificial
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.2 }}
          className="text-4xl sm:text-5xl md:text-7xl font-extrabold tracking-tight leading-tight"
        >
          Explora nuestro catálogo de{" "}
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-brand-yellow via-amber-300 to-yellow-400">
            productos
          </span>.
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.4 }}
          className="mt-6 text-lg sm:text-xl md:text-2xl text-gray-300 max-w-2xl font-light leading-relaxed"
        >
          Encuentra rápidamente lo que necesitas. Organización y clasificación automatizada mediante inteligencia artificial.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.8, delay: 0.6 }}
          className="mt-10 flex flex-col sm:flex-row gap-4"
        >
          <button
            onClick={handleScrollToCatalog}
            className="group relative inline-flex items-center justify-center px-8 py-4 font-semibold text-white bg-brand-blue rounded-xl overflow-hidden transition-all duration-300 hover:bg-brand-yellow hover:text-brand-bg hover:scale-105 active:scale-95 shadow-lg shadow-blue-900/40 hover:shadow-yellow-500/20"
          >
            Ver catálogo
            <ArrowDown className="ml-2 w-5 h-5 transition-transform duration-300 group-hover:translate-y-1" />
          </button>
        </motion.div>
      </div>

      {/* Floating indicator */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: [0, 1, 0] }}
        transition={{ repeat: Infinity, duration: 2, delay: 1 }}
        className="absolute bottom-8 cursor-pointer"
        onClick={handleScrollToCatalog}
      >
        <span className="text-xs tracking-widest text-gray-400 uppercase block mb-2">Desplazar</span>
        <div className="w-5 h-8 border-2 border-gray-400 rounded-full mx-auto flex justify-center py-1.5">
          <div className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" />
        </div>
      </motion.div>
    </section>
  );
}
