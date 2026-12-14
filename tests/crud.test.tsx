import '@testing-library/jest-dom/vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import AdminMantenedor from '../src/paginas/AdminMantenedor';
import { ErrorApi } from '../src/api/cliente';
import * as apiProductos from '../src/api/productos';
import * as apiCategorias from '../src/api/categorias';
import type { Producto } from '../src/api/tipos';
import { categoriasApi, copiaProductos, productosApi } from './datosPrueba';

// Se reemplaza la capa REST (src/api) por funciones simuladas: la prueba verifica
// qué endpoint llama la interfaz y cómo muestra la respuesta, sin levantar el backend.
vi.mock('../src/api/productos', () => ({
    listarProductos: vi.fn(),
    crearProducto: vi.fn(),
    editarProducto: vi.fn(),
    eliminarProducto: vi.fn(),
    obtenerProductoPorCodigo: vi.fn(),
}));
vi.mock('../src/api/categorias', () => ({ listarCategorias: vi.fn() }));

const api = vi.mocked(apiProductos);

// Estas pruebas escriben en varios campos del formulario: en equipos lentos pueden tardar más de 5 s
vi.setConfig({ testTimeout: 20000 });

const renderMantenedor = async () => {
    render(<MemoryRouter><AdminMantenedor /></MemoryRouter>);
    // Espera a que termine GET /productos y GET /categorias
    await screen.findByText(`Inventario Actual (${productosApi.length})`);
};
const filas = () => within(screen.getByRole('table')).getAllByRole('row').slice(1);
const escribir = (etiqueta: string, valor: string) =>
    fireEvent.change(screen.getByLabelText(etiqueta), { target: { value: valor } });

const llenarFormulario = () => {
    escribir('Código', 'ts001');
    escribir('Nombre del producto', 'Afinador Pro');
    escribir('Categoría', 'Accesorios');
    escribir('Marca', 'Korg');
    escribir('Modelo', 'TM-60');
    escribir('Precio ($)', '25990');
    escribir('Stock', '4');
};

beforeEach(() => {
    vi.clearAllMocks();
    vi.restoreAllMocks();
    api.listarProductos.mockResolvedValue(copiaProductos());
    vi.mocked(apiCategorias.listarCategorias).mockResolvedValue(categoriasApi);
});

describe('Mantenedor de productos: lectura (GET /productos)', () => {
    it('lista en la tabla todos los productos que entrega el backend', async () => {
        await renderMantenedor();

        expect(api.listarProductos).toHaveBeenCalledTimes(1);
        expect(filas()).toHaveLength(productosApi.length);
    });

    it('muestra un mensaje si el servicio de inventario no responde', async () => {
        api.listarProductos.mockRejectedValue(new ErrorApi(503, 'El servicio no está disponible en este momento.'));
        render(<MemoryRouter><AdminMantenedor /></MemoryRouter>);

        expect(await screen.findByRole('status')).toHaveTextContent('No se pudo cargar el inventario');
    });
});

describe('Mantenedor de productos: creación (POST /productos)', () => {
    it('muestra los errores al enviar el formulario vacío y no llama al backend', async () => {
        await renderMantenedor();
        expect(screen.queryByText('El código es obligatorio.')).not.toBeInTheDocument();

        fireEvent.click(screen.getByRole('button', { name: 'Guardar Producto' }));

        expect(screen.getByText('El código es obligatorio.')).toBeInTheDocument();
        expect(screen.getByText('Debe seleccionar una categoría.')).toBeInTheDocument();
        expect(api.crearProducto).not.toHaveBeenCalled();
    });

    it('envía el producto al backend con el código en mayúsculas y lo agrega a la tabla', async () => {
        const creado: Producto = {
            id: 999, idCategoria: 9, codigo: 'TS001', nombreproducto: 'Afinador Pro', categoria: 'Accesorios',
            marca: 'Korg', modelo: 'TM-60', precio: 25990, stock: 4,
        };
        api.crearProducto.mockResolvedValue(creado);
        await renderMantenedor();

        llenarFormulario();
        fireEvent.click(screen.getByRole('button', { name: 'Guardar Producto' }));

        expect(await screen.findByRole('cell', { name: 'TS001' })).toBeInTheDocument();
        expect(api.crearProducto).toHaveBeenCalledWith(expect.objectContaining({
            codigo: 'TS001', categoria: 'Accesorios', precio: 25990, stock: 4,
        }));
        expect(filas()).toHaveLength(productosApi.length + 1);
    });

    it('muestra bajo el campo Código el 409 del backend cuando el código ya existe', async () => {
        api.crearProducto.mockRejectedValue(new ErrorApi(409, 'Este código ya existe.'));
        await renderMantenedor();

        llenarFormulario();
        fireEvent.click(screen.getByRole('button', { name: 'Guardar Producto' }));

        expect(await screen.findByText('Este código ya existe.')).toBeInTheDocument();
        expect(filas()).toHaveLength(productosApi.length);
    });
});

describe('Mantenedor de productos: actualización (PATCH /productos/{id})', () => {
    it('edita el precio y actualiza la fila con la respuesta del backend', async () => {
        const original = productosApi.find(p => p.codigo === 'GA001')!;
        api.editarProducto.mockImplementation(async (id, cambios) => ({ ...original, ...cambios, id }));
        await renderMantenedor();

        fireEvent.click(screen.getByRole('button', { name: 'Editar GA001' }));
        expect(screen.getByLabelText('Código')).toBeDisabled();
        escribir('Precio ($)', '111111');
        fireEvent.click(screen.getByRole('button', { name: 'Actualizar Cambios' }));

        expect(await screen.findByText('$111.111')).toBeInTheDocument();
        expect(api.editarProducto).toHaveBeenCalledWith(original.id, expect.objectContaining({ precio: 111111 }));
    });
});

describe('Mantenedor de productos: eliminación (DELETE /productos/{id})', () => {
    it('solo llama al backend si el usuario confirma', async () => {
        const confirmar = vi.spyOn(window, 'confirm').mockReturnValueOnce(false).mockReturnValueOnce(true);
        api.eliminarProducto.mockResolvedValue(undefined);
        const id = productosApi.find(p => p.codigo === 'GA001')!.id;
        await renderMantenedor();

        fireEvent.click(screen.getByRole('button', { name: 'Eliminar GA001' }));
        expect(api.eliminarProducto).not.toHaveBeenCalled();
        expect(screen.getByRole('cell', { name: 'GA001' })).toBeInTheDocument();

        fireEvent.click(screen.getByRole('button', { name: 'Eliminar GA001' }));

        await waitFor(() => expect(screen.queryByRole('cell', { name: 'GA001' })).not.toBeInTheDocument());
        expect(confirmar).toHaveBeenCalledTimes(2);
        expect(api.eliminarProducto).toHaveBeenCalledWith(id);
    });
});
