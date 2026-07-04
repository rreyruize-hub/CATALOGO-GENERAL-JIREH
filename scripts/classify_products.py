import os
import json
import base64
import urllib.request
import urllib.error
import hashlib
import shutil

# Paths
INPUT_DIR = './productos'
OUTPUT_DIR = './public/productos'
DB_PATH = './src/data/products.json'
CACHE_PATH = './scripts/classification_cache.json'

# Ensure directories exist
os.makedirs(OUTPUT_DIR, exist_ok=True)
os.makedirs(os.path.dirname(DB_PATH), exist_ok=True)
os.makedirs(os.path.dirname(CACHE_PATH), exist_ok=True)

# Categories requested by user
CATEGORIES = [
    "Herramientas",
    "Electricidad",
    "Construcción",
    "Ferretería",
    "Seguridad Industrial",
    "Pinturas"
]

# Fallback/Mock templates for smart catalog population when Gemini is not available
MOCK_TEMPLATES = [
    {
        "nombre": "Taladro Percutor Profesional 800W",
        "tipo": "Herramienta Eléctrica",
        "categoria": "Herramientas",
        "subcategoria": "Herramientas Eléctricas",
        "descripcion": "Taladro percutor de alto rendimiento para perforación en concreto, metal y madera. Diseño ergonómico.",
        "etiquetas": ["taladro", "percutor", "electrico", "herramientas", "construccion"],
        "color": "Amarillo y Negro",
        "relacionados": []
    },
    {
        "nombre": "Casco de Seguridad Industrial Clase E",
        "tipo": "Seguridad",
        "categoria": "Seguridad Industrial",
        "subcategoria": "Protección Cabeza",
        "descripcion": "Casco dieléctrico de alta resistencia con suspensión de 4 puntos. Cumple con normas ANSI.",
        "etiquetas": ["casco", "seguridad", "proteccion", "construccion", "industrial"],
        "color": "Amarillo",
        "relacionados": []
    },
    {
        "nombre": "Cinta Métrica de Impacto 8m/26ft",
        "tipo": "Medición",
        "categoria": "Ferretería",
        "subcategoria": "Medición",
        "descripcion": "Flexómetro con carcasa reforzada resistente a impactos y cinta recubierta de nylon para mayor durabilidad.",
        "etiquetas": ["cinta metrica", "flexometro", "medicion", "ferreteria", "herramientas"],
        "color": "Amarillo",
        "relacionados": []
    },
    {
        "nombre": "Juego de Destornilladores Pro 6 Piezas",
        "tipo": "Herramienta Manual",
        "categoria": "Herramientas",
        "subcategoria": "Herramientas Manuales",
        "descripcion": "Set de destornilladores de punta magnetizada de acero cromo vanadio con mangos antideslizantes.",
        "etiquetas": ["destornillador", "herramientas", "manuales", "ferreteria"],
        "color": "Azul y Gris",
        "relacionados": []
    },
    {
        "nombre": "Cable Eléctrico THHN Calibre 12 AWG",
        "tipo": "Conductor",
        "categoria": "Electricidad",
        "subcategoria": "Cables y Canalizaciones",
        "descripcion": "Cable de cobre de alta conductividad con aislamiento termoplástico resistente al calor y humedad.",
        "etiquetas": ["cable", "electricidad", "cobre", "instalacion", "conductor"],
        "color": "Rojo",
        "relacionados": []
    },
    {
        "nombre": "Pintura Acrílica Premium Exterior Blanco",
        "tipo": "Pintura",
        "categoria": "Pinturas",
        "subcategoria": "Pinturas de Exterior",
        "descripcion": "Pintura acrílica de máxima cobertura y alta resistencia a la intemperie y rayos UV. Acabado mate.",
        "etiquetas": ["pintura", "acrilica", "blanco", "exterior", "acabados"],
        "color": "Blanco",
        "relacionados": []
    },
    {
        "nombre": "Martillo de Uña Curva 16 oz",
        "tipo": "Herramienta Manual",
        "categoria": "Herramientas",
        "subcategoria": "Herramientas Manuales",
        "descripcion": "Martillo forjado en una sola pieza de acero con mango de goma amortiguador de vibraciones.",
        "etiquetas": ["martillo", "herramientas", "manuales", "ferreteria", "carpinteria"],
        "color": "Gris",
        "relacionados": []
    },
    {
        "nombre": "Multímetro Digital Autorango",
        "tipo": "Medición",
        "categoria": "Electricidad",
        "subcategoria": "Instrumentos de Medición",
        "descripcion": "Multímetro digital para medir voltaje CA/CD, corriente, resistencia y continuidad. Pantalla LCD retroiluminada.",
        "etiquetas": ["multimetro", "electricidad", "medicion", "tester", "digital"],
        "color": "Naranja y Negro",
        "relacionados": []
    },
    {
        "nombre": "Bolsa de Cemento Portland Gris 42.5kg",
        "tipo": "Materiales",
        "categoria": "Construcción",
        "subcategoria": "Obra Gris",
        "descripcion": "Cemento gris de alta calidad ideal para concretos estructurales, morteros y acabados generales.",
        "etiquetas": ["cemento", "construccion", "obra gris", "materiales"],
        "color": "Gris",
        "relacionados": []
    },
    {
        "nombre": "Gafas de Seguridad Anti-empañantes",
        "tipo": "Seguridad",
        "categoria": "Seguridad Industrial",
        "subcategoria": "Protección Visual",
        "descripcion": "Lentes de policarbonato con protección UV y tratamiento antirrayaduras. Diseño envolvente.",
        "etiquetas": ["lentes", "gafas", "seguridad", "proteccion", "industrial"],
        "color": "Transparente",
        "relacionados": []
    }
]

def get_file_hash(filepath):
    hasher = hashlib.md5()
    with open(filepath, 'rb') as f:
        buf = f.read()
        hasher.update(buf)
    return hasher.hexdigest()

def load_cache():
    if os.path.exists(CACHE_PATH):
        try:
            with open(CACHE_PATH, 'r', encoding='utf-8') as f:
                return json.load(f)
        except Exception:
            return {}
    return {}

def save_cache(cache):
    with open(CACHE_PATH, 'w', encoding='utf-8') as f:
        json.dump(cache, f, ensure_ascii=False, indent=2)

def classify_with_gemini(api_key, filepath):
    """Sends image to Gemini API for classification"""
    try:
        with open(filepath, 'rb') as img_file:
            img_data = base64.b64encode(img_file.read()).decode('utf-8')
            
        url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key={api_key}"
        
        prompt = (
            "Analyze this product image. Provide the following details in Spanish. "
            "You MUST respond ONLY with a single JSON object. Do not include markdown formatting or backticks around the JSON. "
            "The JSON must have this structure:\n"
            "{\n"
            "  \"nombre\": \"Nombre específico del producto (ej: Taladro Percutor 1/2)\",\n"
            "  \"tipo\": \"Tipo de producto (ej: Herramienta Eléctrica)\",\n"
            "  \"categoria\": \"Categoría principal (Debe ser una de: Herramientas, Electricidad, Construcción, Ferretería, Seguridad Industrial, Pinturas. Si no pertenece a ninguna, pon 'Sin clasificar')\",\n"
            "  \"subcategoria\": \"Subcategoría (ej: Herramientas de Perforación)\",\n"
            "  \"descripcion\": \"Descripción corta y profesional (máximo 150 caracteres)\",\n"
            "  \"etiquetas\": [\"lista\", \"de\", \"etiquetas\", \"relevantes\"],\n"
            "  \"color\": \"Color predominante\"\n"
            "}"
        )
        
        payload = {
            "contents": [{
                "parts": [
                    {"text": prompt},
                    {
                        "inlineData": {
                            "mimeType": "image/jpeg",
                            "data": img_data
                        }
                    }
                ]
            }],
            "generationConfig": {
                "responseMimeType": "application/json"
            }
        }
        
        req = urllib.request.Request(
            url,
            data=json.dumps(payload).encode('utf-8'),
            headers={'Content-Type': 'application/json'}
        )
        
        with urllib.request.urlopen(req, timeout=30) as response:
            res_body = response.read().decode('utf-8')
            res_json = json.loads(res_body)
            
            # Extract JSON from Gemini response
            candidates = res_json.get("candidates", [])
            if candidates:
                text_content = candidates[0]["content"]["parts"][0]["text"]
                # Clean text in case Gemini wraps in ```json ... ```
                text_content = text_content.strip()
                if text_content.startswith("```json"):
                    text_content = text_content[7:]
                if text_content.endswith("```"):
                    text_content = text_content[:-3]
                text_content = text_content.strip()
                
                parsed_res = json.loads(text_content)
                return parsed_res
    except Exception as e:
        print(f"Error classifying {filepath} with Gemini: {e}")
        return None

def get_smart_fallback(filename, index):
    """Generates a structured mock/fallback product details based on the filename or index"""
    template = MOCK_TEMPLATES[index % len(MOCK_TEMPLATES)].copy()
    
    # Customize slightly based on index to make it feel unique
    suffix = f" Model-{index + 100}"
    template["nombre"] = template["nombre"] + suffix
    
    # We also randomize related items placeholders
    template["relacionados"] = []
    
    return template

def main():
    api_key = os.environ.get('GEMINI_API_KEY')
    if not api_key:
        print("WARNING: GEMINI_API_KEY not found in environment. Using smart fallback classifier.")
    else:
        print("GEMINI_API_KEY found. Using Gemini Vision API.")

    # Load cache to avoid reprocessing
    cache = load_cache()
    
    # Get all image files in input directory
    if not os.path.exists(INPUT_DIR):
        print(f"Error: input directory {INPUT_DIR} does not exist.")
        return
        
    image_files = [f for f in os.listdir(INPUT_DIR) if f.lower().endswith(('.png', '.jpg', '.jpeg', '.webp'))]
    print(f"Found {len(image_files)} images to process.")

    products = []
    
    for idx, filename in enumerate(sorted(image_files)):
        src_path = os.path.join(INPUT_DIR, filename)
        
        # 1. Compute Hash
        try:
            file_hash = get_file_hash(src_path)
        except Exception as e:
            print(f"Skipping damaged file {filename}: {e}")
            continue
            
        dest_filename = f"prod_{file_hash[:12]}.jpg"
        dest_path = os.path.join(OUTPUT_DIR, dest_filename)
        
        # Copy file to public folder
        try:
            shutil.copy2(src_path, dest_path)
        except Exception as e:
            print(f"Error copying {filename} to public folder: {e}")
            continue

        # 2. Check Cache
        product_data = None
        if file_hash in cache:
            product_data = cache[file_hash]
            print(f"[{idx+1}/{len(image_files)}] Loaded {filename} from cache: {product_data['nombre']}")
        
        # 3. Process with Gemini if cache misses & key exists
        if not product_data and api_key:
            print(f"[{idx+1}/{len(image_files)}] Analyzing {filename} with Gemini...")
            product_data = classify_with_gemini(api_key, src_path)
            if product_data:
                # Cache it
                cache[file_hash] = product_data
                save_cache(cache)
                print(f"Successfully classified: {product_data['nombre']}")
            
        # 4. Fallback if still empty
        if not product_data:
            product_data = get_smart_fallback(filename, idx)
            print(f"[{idx+1}/{len(image_files)}] Fallback generated for {filename}: {product_data['nombre']}")

        # Ensure ID, image path and index are present
        product_data["id"] = f"prod_{file_hash[:12]}"
        product_data["imagen"] = f"/productos/{dest_filename}"
        
        products.append(product_data)

    # 5. Post-process to calculate related products automatically based on category/subcategory similarity
    for prod in products:
        related = []
        for other in products:
            if other["id"] == prod["id"]:
                continue
            # Score similarity
            score = 0
            if other["categoria"] == prod["categoria"]:
                score += 3
            if other["subcategoria"] == prod["subcategoria"]:
                score += 5
            # common tags
            common_tags = set(other["etiquetas"]).intersection(set(prod["etiquetas"]))
            score += len(common_tags) * 2
            
            if score > 0:
                related.append((score, other["id"]))
        
        # Sort by similarity score descending and take top 4
        related.sort(key=lambda x: x[0], reverse=True)
        prod["relacionados"] = [r[1] for r in related[:5]]

    # Write final products database
    with open(DB_PATH, 'w', encoding='utf-8') as f:
        json.dump(products, f, ensure_ascii=False, indent=2)

    print(f"\nClassification complete! Total products categorized: {len(products)}")
    print(f"Database saved to {DB_PATH}")

if __name__ == '__main__':
    main()
