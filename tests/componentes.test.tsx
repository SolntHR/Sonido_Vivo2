import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import BotonAgregar from '../src/componentes/atomos/BotonAgregar';
import BotonCarrito from '../src/componentes/atomos/BotonCarrito';
import CampoFormulario from '../src/componentes/moleculas/CampoFormulario';
import { AuthProvider } from '../src/context/AuthContext';
import Contacto from '../src/paginas/Contacto';

// Contacto usa useAuth (para completar nombre y correo si hay sesión) y Link,
// por eso se renderiza dentro de AuthProvider y de un Router, igual que en App.tsx.
describe('clases responsivas en Contacto', () => {
    const markup = renderToStaticMarkup(
        createElement(MemoryRouter, null, createElement(AuthProvider, null, createElement(Contacto))),
    );

    it('mantiene la columna de información a ancho completo en móvil', () => {
        expect(markup).toContain('class="col-12 col-lg-4"');
    });

    it('mantiene el formulario a ancho completo en móvil y cambia en escritorio', () => {
        expect(markup).toContain('class="col-12 col-lg-6"');
    });
});

describe('renderizado dinámico de BotonCarrito', () => {
    it('muestra la cantidad actual de productos en el contador', () => {
        const markup = renderToStaticMarkup(
            createElement(BotonCarrito, { cantidad: 3, onClick: vi.fn() }),
        );

        expect(markup).toContain('>3</span>');
    });

    it('oculta el contador cuando la cantidad es cero', () => {
        const markup = renderToStaticMarkup(
            createElement(BotonCarrito, { cantidad: 0, onClick: vi.fn() }),
        );

        expect(markup).not.toContain('badge rounded-pill');
    });
});

describe('renderizado dinámico de BotonAgregar', () => {
    it('muestra el texto personalizado y habilita el botón cuando hay stock', () => {
        const markup = renderToStaticMarkup(
            createElement(BotonAgregar, {
                onClick: vi.fn(),
                texto: 'Añadir al carrito',
                deshabilitado: false,
            }),
        );

        expect(markup).toContain('Añadir al carrito');
        expect(markup).not.toContain('disabled=""');
    });

    it('deshabilita el botón cuando no hay stock', () => {
        const markup = renderToStaticMarkup(
            createElement(BotonAgregar, {
                onClick: vi.fn(),
                texto: 'Sin Stock',
                deshabilitado: true,
            }),
        );

        expect(markup).toContain('Sin Stock');
        expect(markup).toContain('disabled=""');
    });
});

describe('CampoFormulario: etiqueta asociada, autocompletar y sugerencias', () => {
    const campo = (nombre: string, tipo = 'text', error?: string) => renderToStaticMarkup(
        createElement(CampoFormulario, { etiqueta: 'Campo', tipo, nombre, valor: '', alCambiar: vi.fn(), error }),
    );

    it('asocia la etiqueta al input con htmlFor/id', () => {
        const markup = campo('correo', 'email');

        expect(markup).toContain('for="campo-correo"');
        expect(markup).toContain('id="campo-correo"');
    });

    it('activa el autocompletado del navegador y muestra una sugerencia de formato', () => {
        const markup = campo('correo', 'email');

        expect(markup).toContain('autoComplete="email"');
        expect(markup).toContain('placeholder="nombre@correo.cl"');
    });

    it('usa current-password en el login y new-password al crear una contraseña', () => {
        expect(campo('contrasena', 'password')).toContain('autoComplete="current-password"');
        expect(campo('password', 'password')).toContain('autoComplete="new-password"');
    });

    it('marca el campo como inválido y lo enlaza con su mensaje de error', () => {
        const markup = campo('rut', 'text', 'El RUN no es válido.');

        expect(markup).toContain('aria-invalid="true"');
        expect(markup).toContain('aria-describedby="campo-rut-error"');
        expect(markup).toContain('El RUN no es válido.');
    });
});
