"""
Clasificador de Productos con IA - Versión con Caché y Lotes
============================================================
- Procesa las imágenes en lotes de 10 para respetar la cuota gratuita de Gemini
- Guarda un caché persistente por hash MD5 para no volver a procesar imágenes ya clasificadas
- Puede reanudarse en cualquier momento sin perder el progreso anterior
- Usa la imagen real para asignar el nombre correcto del producto
"""

import os
import json
import base64
import urllib.request
import urllib.error
import hashlib
import shutil
import re
import unicodedata
import ssl
import time
import sys

# Bypass SSL verification issues on macOS
try:
    ssl._create_default_https_context = ssl._create_unverified_context
except AttributeError:
    pass

# ─── Paths ─────────────────────────────────────────────────────────────────
INPUT_DIR  = './productos'
OUTPUT_DIR = './public/productos'
DB_PATH    = './src/data/products.json'
CACHE_PATH = './scripts/ai_cache.json'   # Persistent hash → classification cache
BATCH_SIZE = 10                          # Max images per run (to respect API quota)
DELAY_SECS = 5                           # Seconds between API calls (12/min < 15 RPM limit)

os.makedirs(OUTPUT_DIR, exist_ok=True)
os.makedirs(os.path.dirname(DB_PATH), exist_ok=True)
os.makedirs(os.path.dirname(CACHE_PATH), exist_ok=True)

# ─── Load .env ─────────────────────────────────────────────────────────────
def load_env():
    env = {}
    if os.path.exists('.env'):
        with open('.env') as f:
            for line in f:
                if '=' in line and not line.startswith('#'):
                    k, v = line.strip().split('=', 1)
                    env[k.strip()] = v.strip()
    return env

# ─── Persistent Cache ───────────────────────────────────────────────────────
def load_cache():
    if os.path.exists(CACHE_PATH):
        try:
            with open(CACHE_PATH, encoding='utf-8') as f:
                return json.load(f)
        except Exception:
            return {}
    return {}

def save_cache(cache):
    with open(CACHE_PATH, 'w', encoding='utf-8') as f:
        json.dump(cache, f, ensure_ascii=False, indent=2)

def file_hash(path):
    h = hashlib.md5()
    with open(path, 'rb') as f:
        h.update(f.read())
    return h.hexdigest()

# ─── Filename sanitizer ─────────────────────────────────────────────────────
def sanitize(name):
    name = unicodedata.normalize('NFKD', name).encode('ascii', 'ignore').decode('ascii')
    name = name.lower()
    name = re.sub(r'[^a-z0-9]+', '_', name).strip('_')
    return name[:50].strip('_') or 'producto'

# ─── Gemini Vision API call ─────────────────────────────────────────────────
def call_gemini(api_key, filepath):
    with open(filepath, 'rb') as f:
        img_b64 = base64.b64encode(f.read()).decode('utf-8')

    url = (
        "https://generativelanguage.googleapis.com/v1beta/models/"
        f"gemini-2.5-flash:generateContent?key={api_key}"
    )
    prompt = (
        "Eres un experto en productos industriales, de ferretería, seguridad, construcción y herramientas. "
        "Analiza detalladamente esta imagen y responde ÚNICAMENTE con un objeto JSON en español, "
        "sin markdown ni backticks. Estructura requerida:\n"
        "{\n"
        "  \"nombre\": \"Nombre comercial real y específico del producto que aparece en la imagen\",\n"
        "  \"nombre_archivo_sugerido\": \"nombre_descriptivo_en_minusculas_sin_extension\",\n"
        "  \"tipo\": \"Tipo específico de producto\",\n"
        "  \"categoria\": \"Una de: Herramientas | Electricidad | Construcción | Ferretería | Seguridad Industrial | Pinturas | Sin clasificar\",\n"
        "  \"subcategoria\": \"Subcategoría específica del producto\",\n"
        "  \"descripcion\": \"Descripción técnica precisa del producto visible en la imagen (máx 150 caracteres)\",\n"
        "  \"etiquetas\": [\"tag1\", \"tag2\", \"tag3\", \"tag4\"],\n"
        "  \"color\": \"Color predominante del producto\"\n"
        "}\n"
        "IMPORTANTE: Describe exactamente lo que ves en la imagen. Si es ropa, di que es ropa. "
        "Si es una herramienta, di qué herramienta. No asumas ni inventes."
    )

    payload = {
        "contents": [{
            "parts": [
                {"text": prompt},
                {"inlineData": {"mimeType": "image/jpeg", "data": img_b64}}
            ]
        }],
        "generationConfig": {"responseMimeType": "application/json"}
    }

    req = urllib.request.Request(
        url,
        data=json.dumps(payload).encode(),
        headers={'Content-Type': 'application/json'}
    )
    with urllib.request.urlopen(req, timeout=30) as resp:
        body = json.loads(resp.read().decode())
        text = body["candidates"][0]["content"]["parts"][0]["text"].strip()
        text = text.removeprefix("```json").removesuffix("```").strip()
        return json.loads(text)

# ─── Gemini call with retry on 429 ─────────────────────────────────────────
def classify(api_key, filepath, retries=2, backoff=15):
    for attempt in range(retries + 1):
        try:
            return call_gemini(api_key, filepath)
        except urllib.error.HTTPError as e:
            if e.code == 429:
                wait = backoff * (attempt + 1)
                print(f"  ⚠️  Cuota alcanzada (429). Esperando {wait}s... (intento {attempt+1}/{retries+1})")
                time.sleep(wait)
            else:
                print(f"  ⚠️  HTTP {e.code}: {e.reason}")
                return None
        except Exception as ex:
            print(f"  ⚠️  Error: {ex}")
            return None
    return None   # All retries exhausted

# ─── Main ───────────────────────────────────────────────────────────────────
def main():
    env = load_env()
    api_key = env.get('GEMINI_API_KEY', '')
    if not api_key:
        print("ERROR: GEMINI_API_KEY no encontrada en .env"); return

    cache = load_cache()

    # Collect all current image files (already-renamed or originals)
    all_files = sorted([
        f for f in os.listdir(INPUT_DIR)
        if f.lower().endswith(('.jpg', '.jpeg', '.png', '.webp'))
    ])

    # ── Find which files still need Gemini classification ──────────────────
    pending = []
    for fname in all_files:
        fpath = os.path.join(INPUT_DIR, fname)
        fhash = file_hash(fpath)
        if fhash not in cache:
            pending.append((fname, fpath, fhash))

    already_done = len(all_files) - len(pending)
    print(f"\n📦 Total imágenes encontradas : {len(all_files)}")
    print(f"✅ Ya clasificadas (en caché) : {already_done}")
    print(f"🔍 Pendientes de clasificar  : {len(pending)}")

    if not pending:
        print("\n🎉 ¡Todas las imágenes ya están clasificadas! Reconstruyendo catálogo...")
    else:
        batch = pending[:BATCH_SIZE]
        print(f"\n🚀 Procesando lote de {len(batch)} imágenes (máximo {BATCH_SIZE} por ejecución)...")
        if len(pending) > BATCH_SIZE:
            remaining = len(pending) - BATCH_SIZE
            print(f"ℹ️  Quedarán {remaining} imágenes para la siguiente ejecución.")

        for i, (fname, fpath, fhash) in enumerate(batch):
            print(f"\n[{i+1}/{len(batch)}] Analizando: {fname}")
            if i > 0:
                time.sleep(DELAY_SECS)

            data = classify(api_key, fpath)

            if data:
                cache[fhash] = data
                save_cache(cache)
                print(f"  ✅ Gemini: {data.get('nombre', 'Sin nombre')}")
            else:
                print(f"  ❌ Cuota agotada para este lote. Ejecuta el script más tarde para continuar.")
                break

    # ── Rebuild full catalog from cache ────────────────────────────────────
    print("\n🔨 Reconstruyendo catálogo completo desde caché...")

    # Clear public/productos before rebuild
    if os.path.exists(OUTPUT_DIR):
        shutil.rmtree(OUTPUT_DIR)
    os.makedirs(OUTPUT_DIR, exist_ok=True)

    used_names = set()
    products   = []

    for fname in sorted(all_files):
        fpath = os.path.join(INPUT_DIR, fname)
        if not os.path.exists(fpath):
            continue

        fhash = file_hash(fpath)
        data  = cache.get(fhash)

        if data:
            base_name = sanitize(data.get('nombre_archivo_sugerido') or data.get('nombre', 'producto'))
            source    = "IA"
        else:
            # Keep current filename as-is (best we can do without API)
            base_name = sanitize(os.path.splitext(fname)[0])
            data = {
                "nombre": base_name.replace('_', ' ').title(),
                "tipo": "General",
                "categoria": "Sin clasificar",
                "subcategoria": "General",
                "descripcion": "Producto pendiente de clasificación por IA.",
                "etiquetas": [],
                "color": "N/A"
            }
            source = "pendiente"

        # Ensure unique filename
        final_name = base_name
        counter = 1
        while final_name in used_names:
            final_name = f"{base_name}_{counter}"
            counter += 1
        used_names.add(final_name)

        new_fname   = f"{final_name}.jpg"
        new_fpath   = os.path.join(INPUT_DIR, new_fname)
        public_path = os.path.join(OUTPUT_DIR, new_fname)

        # Rename in productos/ if needed
        if fpath != new_fpath:
            try:
                os.rename(fpath, new_fpath)
            except Exception as e:
                print(f"  ⚠️  No se pudo renombrar {fname}: {e}")
                new_fpath   = fpath
                new_fname   = fname

        # Copy to public/
        shutil.copy2(new_fpath, public_path)

        products.append({
            "id":           f"prod_{final_name}",
            "nombre":       data.get("nombre", new_fname),
            "tipo":         data.get("tipo", "General"),
            "categoria":    data.get("categoria", "Sin clasificar"),
            "subcategoria": data.get("subcategoria", "General"),
            "descripcion":  data.get("descripcion", ""),
            "etiquetas":    data.get("etiquetas", []),
            "color":        data.get("color", ""),
            "imagen":       f"/productos/{new_fname}",
            "relacionados": [],
            "_source":      source
        })

    # ── Calculate related products ──────────────────────────────────────────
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

    # ── Save JSON ───────────────────────────────────────────────────────────
    # Remove internal _source field before saving
    for p in products:
        p.pop("_source", None)

    with open(DB_PATH, 'w', encoding='utf-8') as f:
        json.dump(products, f, ensure_ascii=False, indent=2)

    classified   = sum(1 for p in products if cache.get(file_hash(
        os.path.join(INPUT_DIR, p["imagen"].split("/")[-1])
    )) for _ in [1])
    
    print(f"\n{'='*55}")
    print(f"✨ Catálogo reconstruido con éxito")
    print(f"   Total productos : {len(products)}")
    print(f"   En caché (IA)   : {len(cache)}")
    print(f"   Sin clasificar  : {len(all_files) - len(cache)}")
    print(f"{'='*55}")

    if len(cache) < len(all_files):
        remaining = len(all_files) - len(cache)
        print(f"\n⏳ Faltan {remaining} imágenes por clasificar con IA.")
        print("   Ejecuta el script nuevamente para continuar (respeta cuota).")
    else:
        print("\n🎉 ¡Todas las imágenes están clasificadas por IA!")

if __name__ == '__main__':
    main()
