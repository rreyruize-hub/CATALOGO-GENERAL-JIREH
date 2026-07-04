"use client";

import Image from "next/image";
import { motion, AnimatePresence } from "framer-motion";
import { Product } from "@/types";
import {
  X, Tag, Palette, ArrowRight, Grid, FileText, Info,
  CheckCircle2, Wrench, ShieldCheck, Zap, Layers, Package,
  Download, Loader2
} from "lucide-react";
import { useEffect, useState, useCallback } from "react";

// ── PDF Generator ────────────────────────────────────────────────────────────
async function downloadFichaPDF(product: Product, fichaData: FichaData) {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });

  const pageW = 210;
  const pageH = 297;
  const margin = 15;
  const contentW = pageW - margin * 2;

  // ── Colors ──
  const azul   = [11,  30,  59]  as [number,number,number];
  const yellow = [255, 213, 74]  as [number,number,number];
  const blanco = [255, 255, 255] as [number,number,number];
  const gris   = [100, 116, 139] as [number,number,number];
  const grisCl = [241, 245, 249] as [number,number,number];
  const verde  = [34,  197, 94]  as [number,number,number];
  const text   = [15,  23,  42]  as [number,number,number];

  let y = 0;

  // ── Header ──────────────────────────────────────────────────────────────
  doc.setFillColor(...azul);
  doc.rect(0, 0, pageW, 42, "F");

  doc.setFillColor(...yellow);
  doc.rect(0, 42, pageW, 2, "F");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(...yellow);
  doc.text("FICHA TÉCNICA DE PRODUCTO", margin, 14);

  doc.setFontSize(18);
  doc.setTextColor(...blanco);
  const titleLines = doc.splitTextToSize(product.nombre.toUpperCase(), contentW - 5);
  doc.text(titleLines, margin, 24);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(180, 200, 230);
  doc.text(`${product.categoria}  ›  ${product.subcategoria}`, margin, 38);
  doc.text(`Generado: ${new Date().toLocaleDateString("es-MX", { year: "numeric", month: "long", day: "numeric" })}`, pageW - margin, 38, { align: "right" });

  y = 52;

  // ── Product image ────────────────────────────────────────────────────────
  try {
    const imgUrl = product.imagen;
    const response = await fetch(imgUrl);
    const blob = await response.blob();
    const reader = new FileReader();
    const imgData: string = await new Promise((resolve) => {
      reader.onload = () => resolve(reader.result as string);
      reader.readAsDataURL(blob);
    });

    const imgH = 65;
    const imgW = 75;
    const imgX = (pageW - imgW) / 2;

    // Shadow / border
    doc.setFillColor(...grisCl);
    doc.roundedRect(imgX - 1, y - 1, imgW + 2, imgH + 2, 3, 3, "F");
    doc.addImage(imgData, "JPEG", imgX, y, imgW, imgH, undefined, "MEDIUM");
    y += imgH + 10;
  } catch {
    y += 5;
  }

  // ── "Para qué sirve" ─────────────────────────────────────────────────────
  doc.setFillColor(...azul);
  doc.roundedRect(margin, y, contentW, 7, 2, 2, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(...yellow);
  doc.text("¿PARA QUÉ SIRVE?", margin + 4, y + 4.8);
  y += 11;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(...text);
  doc.setFillColor(...grisCl);
  const paraLines = doc.splitTextToSize(fichaData.paraQueSirve, contentW - 6);
  const paraH = paraLines.length * 4.5 + 5;
  doc.roundedRect(margin, y, contentW, paraH, 2, 2, "F");
  doc.text(paraLines, margin + 3, y + 4);
  y += paraH + 8;

  // ── Especificaciones ─────────────────────────────────────────────────────
  doc.setFillColor(...azul);
  doc.roundedRect(margin, y, contentW, 7, 2, 2, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(...yellow);
  doc.text("ESPECIFICACIONES", margin + 4, y + 4.8);
  y += 11;

  const colW = (contentW - 4) / 2;
  fichaData.features.forEach((feat, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const fx = margin + col * (colW + 4);
    const fy = y + row * 13;

    doc.setFillColor(...grisCl);
    doc.roundedRect(fx, fy, colW, 11, 2, 2, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(6.5);
    doc.setTextColor(...gris);
    doc.text(feat.label.toUpperCase(), fx + 3, fy + 4);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.5);
    doc.setTextColor(...text);
    doc.text(feat.value, fx + 3, fy + 8.5);
  });
  y += Math.ceil(fichaData.features.length / 2) * 13 + 8;

  // ── Aplicaciones ─────────────────────────────────────────────────────────
  doc.setFillColor(...azul);
  doc.roundedRect(margin, y, contentW, 7, 2, 2, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(...yellow);
  doc.text("APLICACIONES", margin + 4, y + 4.8);
  y += 11;

  const appColW = (contentW - 6) / 2;
  fichaData.aplicaciones.forEach((app, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const ax = margin + col * (appColW + 6);
    const ay = y + row * 6.5;

    doc.setFillColor(...verde);
    doc.circle(ax + 1.5, ay + 2.5, 1.2, "F");
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(...text);
    doc.text(app, ax + 4.5, ay + 4);
  });
  y += Math.ceil(fichaData.aplicaciones.length / 2) * 6.5 + 8;

  // ── Quality badge ─────────────────────────────────────────────────────────
  doc.setFillColor(240, 253, 244);
  doc.setDrawColor(...verde);
  doc.setLineWidth(0.3);
  doc.roundedRect(margin, y, contentW, 12, 2, 2, "FD");
  doc.setFillColor(...verde);
  doc.circle(margin + 6, y + 6, 3.5, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7);
  doc.setTextColor(...verde);
  doc.text("✓", margin + 4.5, y + 7.3);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.5);
  doc.setTextColor(21, 128, 61);
  doc.text("Producto verificado — Cumple estándares de calidad industrial y comercial", margin + 12, y + 7.5);
  y += 18;

  // ── Tags ─────────────────────────────────────────────────────────────────
  if (product.etiquetas.length > 0) {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7);
    doc.setTextColor(...gris);
    doc.text("PALABRAS CLAVE:", margin, y + 4);
    let tx = margin + 32;
    product.etiquetas.slice(0, 8).forEach((tag) => {
      const tw = doc.getTextWidth(tag) + 6;
      if (tx + tw > pageW - margin) { tx = margin + 32; y += 7; }
      doc.setFillColor(...azul);
      doc.roundedRect(tx, y, tw, 5.5, 1.5, 1.5, "F");
      doc.setFont("helvetica", "normal");
      doc.setFontSize(6.5);
      doc.setTextColor(...blanco);
      doc.text(tag, tx + 3, y + 3.8);
      tx += tw + 2;
    });
    y += 12;
  }

  // ── Footer ────────────────────────────────────────────────────────────────
  doc.setFillColor(...azul);
  doc.rect(0, pageH - 12, pageW, 12, "F");
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7);
  doc.setTextColor(150, 180, 220);
  doc.text("Catálogo Inteligente de Productos  ·  Generado con Inteligencia Artificial", pageW / 2, pageH - 5, { align: "center" });

  doc.save(`ficha_tecnica_${product.id.replace("prod_","")}.pdf`);
}

// ── Technical content builder ─────────────────────────────────────────────
export interface FichaData {
  paraQueSirve: string;
  features: { icon: string; label: string; value: string }[];
  aplicaciones: string[];
}

export function buildFichaTecnica(product: Product): FichaData {
  const cat  = product.categoria.toLowerCase();
  const sub  = product.subcategoria.toLowerCase();
  const tags = product.etiquetas.map((t) => t.toLowerCase());
  const nombre = product.nombre;

  let paraQueSirve = product.descripcion;
  if (cat.includes("herramienta") && sub.includes("eléctri")) {
    paraQueSirve = `${nombre} está diseñado para profesionales de la construcción y mantenimiento industrial. Permite realizar trabajos de perforación, atornillado o corte con alta precisión y potencia, reduciendo tiempos de trabajo y esfuerzo físico. Ideal para uso continuo en obra.`;
  } else if (cat.includes("herramienta") && sub.includes("manual")) {
    paraQueSirve = `${nombre} es una herramienta de mano de uso universal en carpintería, construcción y mantenimiento. Fabricada en acero de alta resistencia para ofrecer máxima durabilidad y seguridad en cada aplicación.`;
  } else if (cat.includes("herramienta") && sub.includes("corte")) {
    paraQueSirve = `${nombre} permite realizar cortes precisos en metales, acero y aleaciones. Diseñado para fresadoras y máquinas CNC, garantiza acabados de alta calidad en producción industrial.`;
  } else if (cat.includes("herramienta") && sub.includes("acceso")) {
    paraQueSirve = `${nombre} son accesorios de repuesto para desconchadoras que facilitan la limpieza y preparación de superficies de concreto, piedra o metal, eliminando capas deterioradas con eficiencia.`;
  } else if (cat.includes("seguridad") && sub.includes("calzado")) {
    paraQueSirve = `${nombre} protege los pies frente a impactos, perforaciones, humedad y deslizamientos en entornos laborales exigentes. Cumple con normas internacionales de seguridad industrial.`;
  } else if (cat.includes("seguridad") && sub.includes("cabeza")) {
    paraQueSirve = `${nombre} protege la cabeza del trabajador contra impactos, objetos caídos y riesgos eléctricos. Su diseño ergonómico garantiza comodidad durante jornadas prolongadas de trabajo.`;
  } else if (cat.includes("seguridad") && sub.includes("visual")) {
    paraQueSirve = `${nombre} protege los ojos frente a partículas, polvo, salpicaduras y radiación UV. Esencial en actividades de soldadura, corte, pulido y trabajo con productos químicos.`;
  } else if (cat.includes("seguridad") && (sub.includes("ropa") || sub.includes("visibilidad"))) {
    paraQueSirve = `${nombre} garantiza la visibilidad del trabajador en condiciones de baja luz o nocturnidad, reduciendo el riesgo de accidentes en obra, vías de tráfico y zonas industriales.`;
  } else if (cat.includes("seguridad") && sub.includes("respirat")) {
    paraQueSirve = `${nombre} filtra partículas finas y contaminantes del aire, protegiendo el sistema respiratorio en ambientes con polvo, humos o vapores tóxicos.`;
  } else if (cat.includes("seguridad") && (sub.includes("señal") || sub.includes("vehic"))) {
    paraQueSirve = `${nombre} mejora la seguridad colectiva delimitando zonas de peligro, alertando al personal y vehículos sobre riesgos en el área de trabajo.`;
  } else if (cat.includes("seguridad") && sub.includes("minero")) {
    paraQueSirve = `${nombre} es equipo de seguridad para maniobras de maquinaria pesada, garantizando la integridad del personal y los equipos en entornos mineros.`;
  } else if (cat.includes("electricidad") && sub.includes("cable")) {
    paraQueSirve = `${nombre} conduce energía eléctrica con alta eficiencia y seguridad en instalaciones residenciales, comerciales e industriales. Su aislamiento previene cortocircuitos y riesgos de incendio.`;
  } else if (cat.includes("electricidad") && sub.includes("medición")) {
    paraQueSirve = `${nombre} mide con precisión voltaje, corriente, resistencia y continuidad en sistemas eléctricos. Indispensable para electricistas y técnicos de mantenimiento industrial.`;
  } else if (cat.includes("construcción") && sub.includes("obra")) {
    paraQueSirve = `${nombre} es el material base para la elaboración de concretos estructurales, morteros de pega y repello. Su resistencia garantiza la durabilidad de cualquier estructura civil.`;
  } else if (cat.includes("construcción") && sub.includes("ventil")) {
    paraQueSirve = `${nombre} permite la circulación controlada de aire en túneles, minas y espacios confinados, manteniendo condiciones seguras de oxígeno y temperatura para el personal.`;
  } else if (cat.includes("construcción") && sub.includes("cubierta")) {
    paraQueSirve = `${nombre} protege cargas, maquinaria o estructuras de la lluvia, polvo y rayos UV durante transporte o almacenaje a la intemperie.`;
  } else if (cat.includes("ferretería") && sub.includes("medición")) {
    paraQueSirve = `${nombre} permite medir distancias con precisión en obra, carpintería y trabajo general. Su cinta reforzada garantiza lecturas exactas en condiciones de campo.`;
  } else if (cat.includes("ferretería") && sub.includes("fijac")) {
    paraQueSirve = `${nombre} asegura que las tuercas de ruedas de vehículos pesados no se aflojen por vibración, previniendo accidentes viales y garantizando la seguridad en ruta.`;
  } else if (cat.includes("pinturas")) {
    paraQueSirve = `${nombre} recubre y protege superficies interiores o exteriores, ofreciendo acabado uniforme, resistencia a la humedad y durabilidad frente a las condiciones ambientales.`;
  }

  const features: FichaData["features"] = [
    { icon: "category", label: "Categoría",    value: product.categoria },
    { icon: "subcat",   label: "Subcategoría", value: product.subcategoria },
    { icon: "type",     label: "Tipo",         value: product.tipo },
  ];
  if (product.color && product.color !== "N/A" && product.color !== "") {
    features.push({ icon: "color", label: "Color", value: product.color });
  }

  let aplicaciones: string[] = [];
  if (cat.includes("herramienta")) {
    aplicaciones = ["Construcción y obra civil", "Mantenimiento industrial", "Carpintería y ebanistería", "Metalmecánica", "Instalaciones en general"];
  } else if (cat.includes("seguridad")) {
    aplicaciones = ["Industria minera y extractiva", "Construcción y obra civil", "Manufactura y planta industrial", "Trabajo en vía pública", "Almacenes y logística"];
  } else if (cat.includes("electricidad")) {
    aplicaciones = ["Instalaciones eléctricas residenciales", "Instalaciones comerciales e industriales", "Mantenimiento preventivo y correctivo", "Sistemas de automatización", "Subestaciones eléctricas"];
  } else if (cat.includes("construcción")) {
    aplicaciones = ["Obra civil y estructural", "Minería y tunelería", "Infraestructura vial", "Proyectos de edificación", "Rehabilitación de estructuras"];
  } else if (cat.includes("ferretería")) {
    aplicaciones = ["Taller y obra", "Mantenimiento vehicular y maquinaria", "Uso doméstico e industrial", "Proyectos de bricolaje", "Carpintería general"];
  } else if (cat.includes("pinturas")) {
    aplicaciones = ["Vivienda y apartamentos", "Locales comerciales", "Industria y planta", "Exterior e intemperie", "Remodelación y acabados"];
  } else {
    aplicaciones = ["Uso industrial general", "Mantenimiento", "Obra y construcción"];
  }

  return { paraQueSirve, features, aplicaciones };
}

// ── Icon helper ───────────────────────────────────────────────────────────
function SpecIcon({ type }: { type: string }) {
  const cls = "w-4 h-4 text-brand-blue flex-shrink-0";
  switch (type) {
    case "category": return <Grid className={cls} />;
    case "subcat":   return <Layers className={cls} />;
    case "type":     return <Package className={cls} />;
    case "color":    return <Palette className={cls} />;
    default:         return <Info className={cls} />;
  }
}

// ── Props ─────────────────────────────────────────────────────────────────
interface ProductModalProps {
  product: Product | null;
  allProducts: Product[];
  onClose: () => void;
  onSelectProduct: (product: Product) => void;
}

// ── Main Component ────────────────────────────────────────────────────────
export default function ProductModal({ product, allProducts, onClose, onSelectProduct }: ProductModalProps) {
  const [activeTab, setActiveTab] = useState<"info" | "ficha">("info");
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    if (product) {
      document.body.style.overflow = "hidden";
      setActiveTab("info");
    } else {
      document.body.style.overflow = "unset";
    }
    return () => { document.body.style.overflow = "unset"; };
  }, [product]);

  const handleDownloadPDF = useCallback(async () => {
    if (!product) return;
    setDownloading(true);
    try {
      const ficha = buildFichaTecnica(product);
      await downloadFichaPDF(product, ficha);
    } catch (e) {
      console.error("Error generando PDF:", e);
    } finally {
      setDownloading(false);
    }
  }, [product]);

  if (!product) return null;

  const relatedProducts = allProducts.filter((p) => product.relacionados.includes(p.id));
  const ficha = buildFichaTecnica(product);

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6">
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-brand-bg/85 backdrop-blur-md"
        />

        {/* Modal */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          transition={{ type: "spring", damping: 25, stiffness: 250 }}
          className="relative w-full max-w-5xl bg-white rounded-3xl overflow-hidden shadow-2xl z-10 border border-slate-100 flex flex-col"
          style={{ maxHeight: "90vh" }}
        >
          {/* Close */}
          <button
            onClick={onClose}
            className="absolute top-4 right-4 z-25 p-2.5 rounded-full bg-slate-100/80 hover:bg-red-50 text-slate-500 hover:text-red-500 hover:rotate-90 transition-all duration-300"
          >
            <X className="w-5 h-5" />
          </button>

          {/* ── Top section: image + header ── */}
          <div className="flex flex-col md:flex-row flex-shrink-0">
            {/* Image — object-contain, no cropping */}
            <div className="relative w-full md:w-64 lg:w-80 flex-shrink-0 bg-white border-r border-slate-100 flex items-center justify-center" style={{ minHeight: "220px" }}>
              <div className="relative w-full h-full p-4" style={{ minHeight: "220px" }}>
                <Image
                  src={product.imagen}
                  alt={product.nombre}
                  fill
                  className="object-contain p-3"
                  priority
                  sizes="320px"
                />
              </div>
              <div className="absolute bottom-3 left-3 bg-brand-blue/90 text-white text-[10px] uppercase font-bold tracking-wider px-3 py-1.5 rounded-full">
                {product.tipo}
              </div>
            </div>

            {/* Header + tabs */}
            <div className="flex flex-col justify-between flex-grow px-6 pt-6 pb-0 min-w-0">
              <div>
                <div className="flex flex-wrap items-center gap-1.5 text-xs font-semibold text-brand-blue uppercase tracking-wider mb-2">
                  <span>{product.categoria}</span>
                  <span className="text-slate-300">/</span>
                  <span className="text-slate-400">{product.subcategoria}</span>
                </div>
                <h2 className="text-xl sm:text-2xl font-extrabold text-brand-text-dark leading-tight pr-12">
                  {product.nombre}
                </h2>
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {product.etiquetas.slice(0, 5).map((tag) => (
                    <span key={tag} className="inline-flex items-center gap-1 bg-blue-50 text-brand-blue text-[10px] px-2 py-0.5 rounded-md font-semibold">
                      <Tag className="w-2.5 h-2.5" />{tag}
                    </span>
                  ))}
                </div>
              </div>

              {/* Tabs */}
              <div className="flex gap-1 mt-5 border-b border-slate-100">
                <button
                  onClick={() => setActiveTab("info")}
                  className={`flex items-center gap-2 px-5 py-3 text-sm font-semibold border-b-2 transition-all duration-200 ${activeTab === "info" ? "border-brand-blue text-brand-blue" : "border-transparent text-slate-400 hover:text-slate-600"}`}
                >
                  <Info className="w-4 h-4" />Información
                </button>
                <button
                  onClick={() => setActiveTab("ficha")}
                  className={`flex items-center gap-2 px-5 py-3 text-sm font-semibold border-b-2 transition-all duration-200 ${activeTab === "ficha" ? "border-brand-yellow text-brand-text-dark" : "border-transparent text-slate-400 hover:text-slate-600"}`}
                >
                  <FileText className="w-4 h-4" />Ficha Técnica
                </button>
              </div>
            </div>
          </div>

          {/* ── Scrollable content ── */}
          <div className="overflow-y-auto flex-grow">
            <AnimatePresence mode="wait">

              {/* TAB: Información */}
              {activeTab === "info" && (
                <motion.div key="info" initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 10 }} transition={{ duration: 0.2 }} className="p-6 sm:p-8 flex flex-col gap-6">
                  <div>
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">Descripción</h4>
                    <p className="text-brand-text-muted leading-relaxed text-sm">{product.descripcion}</p>
                  </div>
                  {product.color && product.color !== "N/A" && product.color !== "" && (
                    <div className="flex items-center gap-2 text-sm text-brand-text-muted">
                      <Palette className="w-4 h-4 text-brand-blue" />
                      <span className="font-medium text-brand-text-dark">Color:</span> {product.color}
                    </div>
                  )}
                  <div>
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">Etiquetas</h4>
                    <div className="flex flex-wrap gap-1.5">
                      {product.etiquetas.map((tag) => (
                        <span key={tag} className="inline-flex items-center gap-1 bg-blue-50 text-brand-blue text-xs px-2.5 py-1 rounded-md font-medium">
                          <Tag className="w-3 h-3" />{tag}
                        </span>
                      ))}
                    </div>
                  </div>
                  {relatedProducts.length > 0 && (
                    <div>
                      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">Productos Relacionados</h4>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                        {relatedProducts.map((rel) => (
                          <div key={rel.id} onClick={() => onSelectProduct(rel)} className="flex items-center gap-2.5 p-2.5 rounded-xl bg-slate-50 hover:bg-blue-50/50 border border-slate-100 cursor-pointer transition-colors group">
                            <div className="relative w-10 h-10 rounded-lg overflow-hidden bg-white border border-slate-100 flex-shrink-0">
                              <Image src={rel.imagen} alt={rel.nombre} fill className="object-contain p-1" />
                            </div>
                            <div className="min-w-0">
                              <p className="text-xs font-bold text-brand-text-dark line-clamp-1 group-hover:text-brand-blue transition-colors">{rel.nombre}</p>
                              <p className="text-[10px] text-brand-text-muted truncate">{rel.subcategoria}</p>
                            </div>
                            <ArrowRight className="w-3.5 h-3.5 text-slate-300 opacity-0 group-hover:opacity-100 ml-auto flex-shrink-0" />
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </motion.div>
              )}

              {/* TAB: Ficha Técnica */}
              {activeTab === "ficha" && (
                <motion.div key="ficha" initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -10 }} transition={{ duration: 0.2 }} className="p-6 sm:p-8 flex flex-col gap-7">

                  {/* Header card */}
                  <div className="flex items-center justify-between p-4 rounded-2xl bg-gradient-to-r from-brand-bg to-blue-900 text-white">
                    <div className="flex items-center gap-3">
                      <div className="p-2.5 bg-brand-yellow/20 rounded-xl">
                        <Wrench className="w-5 h-5 text-brand-yellow" />
                      </div>
                      <div>
                        <p className="text-[10px] uppercase tracking-widest text-slate-400 font-semibold">Ficha Técnica Oficial</p>
                        <p className="font-bold text-sm leading-tight">{product.nombre}</p>
                      </div>
                    </div>
                    {/* ─── PDF DOWNLOAD BUTTON ─── */}
                    <button
                      onClick={handleDownloadPDF}
                      disabled={downloading}
                      className="flex items-center gap-2 px-4 py-2.5 bg-brand-yellow text-brand-bg font-bold text-xs rounded-xl hover:bg-yellow-300 active:scale-95 transition-all duration-200 shadow-lg shadow-yellow-500/20 disabled:opacity-60 disabled:cursor-wait flex-shrink-0"
                    >
                      {downloading
                        ? <><Loader2 className="w-4 h-4 animate-spin" />Generando...</>
                        : <><Download className="w-4 h-4" />Descargar PDF</>
                      }
                    </button>
                  </div>

                  {/* Para qué sirve */}
                  <div>
                    <div className="flex items-center gap-2 mb-3">
                      <div className="w-1 h-5 bg-brand-yellow rounded-full" />
                      <h4 className="text-sm font-extrabold text-brand-text-dark uppercase tracking-wide">¿Para qué sirve?</h4>
                    </div>
                    <p className="text-brand-text-muted leading-relaxed text-sm bg-slate-50 rounded-xl p-4 border border-slate-100">
                      {ficha.paraQueSirve}
                    </p>
                  </div>

                  {/* Especificaciones */}
                  <div>
                    <div className="flex items-center gap-2 mb-3">
                      <div className="w-1 h-5 bg-brand-blue rounded-full" />
                      <h4 className="text-sm font-extrabold text-brand-text-dark uppercase tracking-wide">Especificaciones</h4>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {ficha.features.map((feat) => (
                        <div key={feat.label} className="flex items-start gap-3 p-3.5 bg-slate-50 rounded-xl border border-slate-100">
                          <div className="p-1.5 bg-blue-50 rounded-lg mt-0.5"><SpecIcon type={feat.icon} /></div>
                          <div className="min-w-0">
                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{feat.label}</p>
                            <p className="text-sm font-semibold text-brand-text-dark mt-0.5">{feat.value}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Aplicaciones */}
                  <div>
                    <div className="flex items-center gap-2 mb-3">
                      <div className="w-1 h-5 bg-green-500 rounded-full" />
                      <h4 className="text-sm font-extrabold text-brand-text-dark uppercase tracking-wide">Aplicaciones</h4>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {ficha.aplicaciones.map((app) => (
                        <div key={app} className="flex items-center gap-2.5 text-sm text-brand-text-muted">
                          <CheckCircle2 className="w-4 h-4 text-green-500 flex-shrink-0" />
                          <span>{app}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Quality badge */}
                  <div className="flex items-center gap-3 p-4 rounded-2xl bg-green-50 border border-green-100">
                    <ShieldCheck className="w-6 h-6 text-green-500 flex-shrink-0" />
                    <p className="text-xs text-green-700 leading-relaxed">
                      <span className="font-bold block">Producto verificado</span>
                      Este producto cumple con los estándares de calidad exigidos para uso industrial y comercial.
                    </p>
                  </div>

                  {/* Tags */}
                  <div>
                    <div className="flex items-center gap-2 mb-3">
                      <Zap className="w-4 h-4 text-brand-yellow" />
                      <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Palabras clave</h4>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {product.etiquetas.map((tag) => (
                        <span key={tag} className="text-[11px] bg-brand-bg text-white px-2.5 py-1 rounded-full font-medium">
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>

                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
