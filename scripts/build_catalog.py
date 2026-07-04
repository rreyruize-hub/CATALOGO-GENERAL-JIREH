"""
Reconstructor inteligente de catálogo
Convierte los nombres de archivo en fichas técnicas completas usando
reglas por palabras clave. No requiere API de Gemini.
"""
import os, json, shutil, re, unicodedata

INPUT_DIR  = './productos'
OUTPUT_DIR = './public/productos'
DB_PATH    = './src/data/products.json'

os.makedirs(OUTPUT_DIR, exist_ok=True)
os.makedirs(os.path.dirname(DB_PATH), exist_ok=True)

# ── Reglas de clasificación por palabras clave ──────────────────────────────
RULES = [
    # (palabras_clave, categoria, subcategoria, tipo, descripcion)
    (["alarma","reversa","hella"],       "Seguridad Industrial","Señalización Vehicular",  "Alarma de Seguridad",   "Alarma sonora de reversa Hella para vehículos y maquinaria pesada."),
    (["bandera","reflectiva","vehiculo"],"Seguridad Industrial","Señalización Vial",        "Señalización",          "Bandera de seguridad reflectiva para identificación de vehículos."),
    (["bota","caucho","dinosaurio"],     "Seguridad Industrial","Calzado de Seguridad",     "Calzado Industrial",    "Bota de caucho DINOSAURIO negra, resistente e impermeable para trabajo pesado."),
    (["bota","seguridad","marron"],      "Seguridad Industrial","Calzado de Seguridad",     "Calzado Industrial",    "Bota de seguridad industrial en cuero marrón con puntera reforzada."),
    (["bota","hule","blanca"],          "Seguridad Industrial","Calzado de Seguridad",     "Calzado Industrial",    "Botas de hule blancas impermeables para industria alimentaria o química."),
    (["botas","hule"],                  "Seguridad Industrial","Calzado de Seguridad",     "Calzado Industrial",    "Botas de hule impermeables para ambientes húmedos y trabajo pesado."),
    (["cable","electrico"],             "Electricidad",         "Cables y Conductores",     "Cable Conductor",       "Cable eléctrico de cobre con aislamiento PVC de alta conductividad."),
    (["camisa","columbia"],             "Seguridad Industrial","Ropa de Trabajo",          "Indumentaria",          "Camisa Columbia PFG Bahama II de manga larga, resistente al sol y agua."),
    (["camisas","visibilidad"],         "Seguridad Industrial","Ropa de Alta Visibilidad", "Indumentaria Reflectiva","Camisas de alta visibilidad con cintas reflectantes para trabajo nocturno."),
    (["camisola","proseguridad"],       "Seguridad Industrial","Ropa de Alta Visibilidad", "Indumentaria Reflectiva","Camisola manga larga PROSEGURIDAD con bandas reflectantes de alta visibilidad."),
    (["casco","msa"],                   "Seguridad Industrial","Protección Cabeza",        "Casco de Seguridad",    "Casco de seguridad industrial MSA de alta resistencia con suspensión ajustable."),
    (["cemento","portland"],            "Construcción",         "Obra Gris",               "Material de Construcción","Cemento Portland Apasco de alta resistencia para concretos y morteros."),
    (["cinta","metrica","stanley"],     "Ferretería",           "Medición",                "Instrumento de Medición","Cinta métrica Stanley con recubrimiento nylon, lectura dual métrico/imperial."),
    (["cinta","reflectiva","3m"],       "Seguridad Industrial","Señalización",             "Material Reflectivo",   "Cinta reflectiva 3M roja de alta intensidad para señalización de seguridad."),
    (["cunas","mineras"],               "Seguridad Industrial","Equipo Minero",            "Equipo de Seguridad",   "Cuñas mineras para inmovilización de vehículos pesados de hasta 5 toneladas."),
    (["ducto","ventilacion","flexible"],"Construcción",         "Ventilación Industrial",  "Sistema de Ventilación","Ducto de ventilación flexible para minería y espacios confinados."),
    (["ductos","rigidos","ventilacion"],"Construcción",         "Ventilación Industrial",  "Sistema de Ventilación","Ductos rígidos de ventilación industrial para minería y construcción."),
    (["filtro","particulas"],           "Seguridad Industrial","Protección Respiratoria",  "Equipo de Respiración", "Filtro de partículas P3 para respirador, alta eficiencia de filtrado."),
    (["fresas","corte","metal"],        "Herramientas",         "Herramientas de Corte",   "Herramienta de Corte",  "Juego de fresas de corte para metal de 4 filos, acero de alta velocidad."),
    (["gafas","seguridad","3m"],        "Seguridad Industrial","Protección Visual",        "Equipo de Seguridad",   "Gafas de seguridad 3M con lentes anti-rayaduras y protección UV."),
    (["indicador","retenedor","tuercas"],"Ferretería",          "Fijaciones y Sujeción",   "Indicador de Seguridad","Indicadores retenedores de tuercas para rueda, seguridad en vehículos pesados."),
    (["juego","llaves","combinadas"],   "Herramientas",         "Herramientas Manuales",   "Herramienta Manual",    "Juego de llaves combinadas de acero cromo vanadio con acabado pulido."),
    (["puntas","desconchadoras"],       "Herramientas",         "Accesorios para Herramientas","Accesorio Industrial","Puntas de repuesto para desconchadoras, para limpieza y preparación de superficies."),
    (["lona","toldo","camion"],         "Construcción",         "Protección y Cubierta",   "Cubierta Industrial",   "Lona toldo impermeable para camión, resistente a rayos UV y lluvia."),
    (["martillo","rotatorio","makita"], "Herramientas",         "Herramientas Eléctricas", "Herramienta Eléctrica", "Martillo rotatorio Makita AVT con tecnología anti-vibración para perforación."),
    (["martillo","truper"],             "Herramientas",         "Herramientas Manuales",   "Herramienta Manual",    "Martillo de uña Truper 16oz con mango anti-vibración para carpintería y construcción."),
    (["monos","trabajo","industriales"],"Seguridad Industrial","Ropa de Trabajo",          "Indumentaria Industrial","Monos de trabajo industriales con bandas reflectantes de alta visibilidad."),
    (["multimetro","fluke"],            "Electricidad",         "Instrumentos de Medición","Instrumento Eléctrico",  "Multímetro digital Fluke 115 de verdadero valor eficaz (TRMS) para electricistas."),
    (["pintura","sherwin"],             "Pinturas",             "Pinturas de Interior",    "Pintura",               "Pintura vinílica Sherwin-Williams de alta cobertura para muros y plafones."),
    (["taladro","percutor","dewalt"],   "Herramientas",         "Herramientas Eléctricas", "Herramienta Eléctrica", "Taladro percutor inalámbrico DeWalt 20V con mandril de 1/2 pulgada."),
    (["uniformes","trabajo"],           "Seguridad Industrial","Ropa de Trabajo",          "Indumentaria Industrial","Uniformes de trabajo personalizados para empresas e instituciones."),
]

DEFAULT = ("Sin clasificar","General","Producto General","Producto de catálogo.")

def humanize(slug):
    """Convert filename slug to a readable title."""
    # Remove trailing numeric suffixes like _107, _116, etc.
    cleaned = re.sub(r'_\d{3}$', '', slug)
    return cleaned.replace('_', ' ').strip().title()

def match_rules(slug):
    words = slug.lower().split('_')
    best_score, best_rule = 0, None
    for kw_list, cat, subcat, tipo, desc in RULES:
        score = sum(1 for kw in kw_list if any(kw in w for w in words))
        if score > best_score:
            best_score, best_rule = score, (cat, subcat, tipo, desc)
    return best_rule or (DEFAULT[0], DEFAULT[1], DEFAULT[2], DEFAULT[3])

def tags_from_slug(slug):
    stopwords = {'de','la','el','en','con','para','y','a','e','un','una','los','las'}
    return [w for w in re.sub(r'_\d{3}$','',slug).split('_') if w not in stopwords and len(w) > 2]

def main():
    image_files = sorted([
        f for f in os.listdir(INPUT_DIR)
        if f.lower().endswith(('.jpg','.jpeg','.png','.webp'))
    ])
    print(f"Encontradas {len(image_files)} imágenes en productos/")

    # Rebuild public/productos/
    if os.path.exists(OUTPUT_DIR):
        shutil.rmtree(OUTPUT_DIR)
    os.makedirs(OUTPUT_DIR, exist_ok=True)

    products = []
    used_ids = set()

    for fname in image_files:
        slug = os.path.splitext(fname)[0]
        cat, subcat, tipo, desc = match_rules(slug)
        nombre = humanize(slug)
        etiquetas = tags_from_slug(slug)

        # Unique product ID
        base_id = f"prod_{slug}"
        pid = base_id
        counter = 1
        while pid in used_ids:
            pid = f"{base_id}_{counter}"
            counter += 1
        used_ids.add(pid)

        # Copy to public/
        shutil.copy2(os.path.join(INPUT_DIR, fname), os.path.join(OUTPUT_DIR, fname))

        products.append({
            "id": pid,
            "nombre": nombre,
            "tipo": tipo,
            "categoria": cat,
            "subcategoria": subcat,
            "descripcion": desc,
            "etiquetas": etiquetas,
            "color": "",
            "imagen": f"/productos/{fname}",
            "relacionados": []
        })

    # Related products by category + subcategory + tags
    for p in products:
        scored = []
        for o in products:
            if o["id"] == p["id"]: continue
            s = 0
            if o["categoria"]    == p["categoria"]:    s += 3
            if o["subcategoria"] == p["subcategoria"]: s += 5
            s += 2 * len(set(o["etiquetas"]) & set(p["etiquetas"]))
            if s > 0: scored.append((s, o["id"]))
        scored.sort(reverse=True)
        p["relacionados"] = [x[1] for x in scored[:5]]

    with open(DB_PATH, 'w', encoding='utf-8') as f:
        json.dump(products, f, ensure_ascii=False, indent=2)

    print(f"\n✅ Catálogo generado: {len(products)} productos")
    print(f"   Guardado en: {DB_PATH}")
    print()

    # Show summary by category
    from collections import Counter
    cats = Counter(p["categoria"] for p in products)
    for c, n in sorted(cats.items()):
        print(f"   {c:30s} → {n} productos")

    print()
    for i, p in enumerate(products, 1):
        print(f"  {i:02d}. [{p['categoria']}] {p['nombre']}")

if __name__ == '__main__':
    main()
