import '@testing-library/jest-dom/vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import Productos from '../src/paginas/Productos';
import { AuthProvider } from '../src/context/AuthContext';
import { CartProvider } from '../src/context/CartProvider';
import { filtrarProductos } from '../src/data/filtros';
import * as apiProductos from '../src/api/productos';
import * as apiCategorias from '../src/api/categorias';
import * as apiCarrito from '../src/api/carrito';
import * as apiUsuarios from '../src/api/usuarios';
import { categoriasApi, cliente, copiaProductos, guardarSesion, productosApi } from './datosPrueba';

vi.mock('../src/api/productos', () => ({ listarProductos: vi.fn(), obtenerProductoPorCodigo: vi.fn() }));
vi.mock('../src/api/categorias', () => ({ listarCategorias: vi.fn() }));
vi.mock('../src/api/carrito', () => ({
    obtenerCarrito: vi.fn(), agregarItem: vi.fn(), quitarItem: vi.fn(), actualizarCantidad: vi.fn(), vaciarCarrito: vi.fn(),
}));
vi.mock('../src/api/usuarios', () => ({ obtenerPerfil: vi.fn(), editarPerfil: vi.fn(), cambiarPassword: vi.fn() }));

const renderProductos = async (ruta = '/productos') => {
    render(
        <MemoryRouter initialEntries={[ruta]}>
            <AuthProvider>
                <CartProvider>
                    <Productos />
                </CartProvider>
            </AuthProvider>
        </MemoryRouter>,
    );
    // Espera a que llegue la respuesta de GET /productos
    await screen.findAllByRole('link', { name: 'Ver producto' });
};

const tarjetas = () => screen.queryAllByRole('link', { name: 'Ver producto' });
const cantidadEn = (categoria: string) => productosApi.filter(p => p.categoria === categoria).length;

beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
    vi.mocked(apiProductos.listarProductos).mockResolvedValue(copiaProductos());
    vi.mocked(apiCategorias.listarCategorias).mockResolvedValue(categoriasApi);
});

describe('filtrarProductos (lógica pura)', () => {
    it('sin filtros devuelve todos los productos', () => {
        expect(filtrarProductos(productosApi, {})).toHaveLength(productosApi.length);
    });

    it('filtra por categoría', () => {
        const resultado = filtrarProductos(productosApi, { categorias: ['Baterías'] });

        expect(resultado.length).toBeGreaterThan(0);
        expect(resultado.every(p => p.categoria === 'Baterías')).toBe(true);
    });

    it('busca por texto sin importar tildes ni mayúsculas', () => {
        const resultado = filtrarProductos(productosApi, { categorias: ['Guitarras Acústicas'], texto: 'YAMAHA' });

        expect(resultado.map(p => p.codigo)).toEqual(['GA001', 'GA003', 'GA005']);
    });
});

describe('Catálogo conectado al backend (Productos.tsx)', () => {
    it('muestra una tarjeta por cada producto recibido de GET /productos', async () => {
        await renderProductos();

        expect(apiProductos.listarProductos).toHaveBeenCalledTimes(1);
        expect(tarjetas()).toHaveLength(productosApi.length);
    });

    it('aplica la categoría que viene en la URL', async () => {
        await renderProductos('/productos?categoria=Baterías');

        expect(screen.getByLabelText('Baterías')).toBeChecked();
        expect(tarjetas()).toHaveLength(cantidadEn('Baterías'));
    });

    it('filtra al marcar una categoría', async () => {
        await renderProductos();

        fireEvent.click(screen.getByLabelText('Micrófonos'));

        expect(tarjetas()).toHaveLength(cantidadEn('Micrófonos'));
    });

    it('muestra el aviso solo cuando la búsqueda no tiene resultados', async () => {
        await renderProductos();
        const buscador = screen.getByRole('searchbox', { name: 'Buscar productos' });
        expect(screen.queryByText('No hay productos')).not.toBeInTheDocument();

        fireEvent.change(buscador, { target: { value: 'zzz' } });

        expect(tarjetas()).toHaveLength(0);
        expect(screen.getByText('No hay productos')).toBeInTheDocument();
    });
});

describe('Agregar al carrito según la sesión', () => {
    it('sin sesión (visitante) guarda el producto en localStorage y no llama al backend', async () => {
        await renderProductos('/productos?categoria=Baterías');

        fireEvent.click(screen.getAllByRole('button', { name: 'Añadir al Carrito' })[0]);

        await waitFor(() => expect(JSON.parse(localStorage.getItem('carritoSonidoVivo')!)).toHaveLength(1));
        expect(apiCarrito.agregarItem).not.toHaveBeenCalled();
    });

    it('con sesión envía POST /carrito/items al microservicio carrito', async () => {
        guardarSesion(cliente);
        vi.mocked(apiUsuarios.obtenerPerfil).mockResolvedValue(cliente);
        vi.mocked(apiCarrito.obtenerCarrito).mockResolvedValue({ items: [], cantidadTotal: 0, total: 0 } as never);
        vi.mocked(apiCarrito.agregarItem).mockResolvedValue({ items: [], cantidadTotal: 1, total: 0 } as never);
        await renderProductos('/productos?categoria=Baterías');
        const primero = productosApi.find(p => p.categoria === 'Baterías' && p.stock > 0)!;

        fireEvent.click(screen.getAllByRole('button', { name: 'Añadir al Carrito' })[0]);

        await waitFor(() => expect(apiCarrito.agregarItem).toHaveBeenCalledWith(primero.codigo, 1));
    });
});
