export interface Product {
  id: string;
  nombre: string;
  tipo: string;
  categoria: string;
  subcategoria: string;
  descripcion: string;
  etiquetas: string[];
  color?: string;
  imagen: string;
  relacionados: string[]; // Array of product IDs
}
