// Datos de prueba con la misma forma que entrega el backend (ProductoResponse y CategoriaResponse).
// Se construyen desde la colección local para no depender del backend al ejecutar las pruebas.
import type { Categoria, Producto, Usuario } from '../src/api/tipos';
import { productos as coleccion } from '../src/data/Coleccion';
import { categorias as coleccionCategorias } from '../src/data/categorias';

export const categoriasApi: Categoria[] = coleccionCategorias.map((c, i) => ({
    id: i + 1,
    nombre: c.nombre,
    descripcion: c.descripcion,
    imagen: c.imagen,
    cantidadProductos: coleccion.filter(p => p.categoria === c.nombre).length,
}));

export const productosApi: Producto[] = coleccion.map((p, i) => ({
    ...p,
    id: i + 1,
    idCategoria: categoriasApi.find(c => c.nombre === p.categoria)?.id ?? 0,
}));

// Devuelve una copia para que ninguna prueba modifique los datos de otra
export const copiaProductos = (): Producto[] => productosApi.map(p => ({ ...p }));

export const admin: Usuario = {
    id: 1, rut: '11111111-1', nombre: 'Admin Test', correo: 'admin@sonidovivo.cl', rol: 'Administrador', activo: true,
};

export const cliente: Usuario = {
    id: 2, rut: '12345678-5', nombre: 'Cliente Test', correo: 'cliente@sonidovivo.cl', rol: 'Cliente', activo: true,
    region: 'Región Metropolitana', comuna: 'Santiago',
};

// Simula una sesión guardada en el navegador (lo mismo que deja AuthContext al iniciar sesión)
export const guardarSesion = (usuario: Usuario, venceEnMs = 60 * 60 * 1000) => {
    localStorage.setItem('tokenSonidoVivo', 'token-de-prueba');
    localStorage.setItem('expiraSonidoVivo', String(Date.now() + venceEnMs));
    localStorage.setItem('usuarioSonidoVivo', JSON.stringify(usuario));
};
