import { afterEach, describe, expect, it } from 'vitest';
// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { MemoryRouter } from 'react-router-dom';
import { createElement } from 'react';
import { RichText } from './RichText';
import { normalizeOrderedItem, parseOrderedItems } from './RichText';

afterEach(() => cleanup());

describe('parseOrderedItems', () => {
  it('normaliza listas de dos instrucciones', () => {
    expect(parseOrderedItems(['1. Abre', '2. Confirma'])).toEqual(['Abre', 'Confirma']);
  });

  it('normaliza listas de tres instrucciones', () => {
    expect(parseOrderedItems(['1. Uno', '2. Dos', '3. Tres'])).toHaveLength(3);
  });

  it('normaliza listas de cinco instrucciones', () => {
    expect(parseOrderedItems(['1. Uno', '2. Dos', '3. Tres', '4. Cuatro', '5. Cinco'])).toHaveLength(5);
  });

  it('normaliza listas de diez instrucciones', () => {
    expect(parseOrderedItems(Array.from({ length: 10 }, (_, i) => `${i + 1}. Paso ${i + 1}`))).toHaveLength(10);
  });

  it('ignora viñetas y texto normal', () => {
    expect(parseOrderedItems(['- Uno', 'Texto normal', '• Dos'])).toEqual([]);
  });

  it('diferencia cantidades y encabezados', () => {
    expect(parseOrderedItems(['Hay 3 documentos.', 'Resultado:', '2. Continúa'])).toEqual(['Continúa']);
  });

  it('elimina encabezados Paso 1 repetidos en el contenido', () => {
    expect(normalizeOrderedItem('Paso 1. Abre la página')).toBe('Abre la página');
    expect(normalizeOrderedItem('Paso 1 — Confirma')).toBe('Confirma');
  });

  it('renderiza cinco pasos únicos con secuencia visible 1 a 5', () => {
    render(createElement(MemoryRouter, null,
      createElement(RichText, { text: '1. Paso 1. Abre el portal\n2. Paso 1. Busca el curso\n3. Paso 1. Revisa requisitos\n4. Paso 1. Completa datos\n5. Paso 1. Confirma inscripción' }),
    ));
    expect(screen.getByText('Abre el portal')).toBeInTheDocument();
    expect(screen.getByText('Busca el curso')).toBeInTheDocument();
    expect(screen.getByText('Revisa requisitos')).toBeInTheDocument();
    expect(screen.getByText('Completa datos')).toBeInTheDocument();
    expect(screen.getByText('Confirma inscripción')).toBeInTheDocument();
    expect(screen.getAllByText(/Paso\s+[1-5]:/i).length).toBe(5);
  });

  it('merge listas SENA separadas por párrafos vacíos aunque todas usen 1.', () => {
    render(createElement(MemoryRouter, null,
      createElement(RichText, { text: '1. **Verifica la gratuidad**: Asegúrate.\n\n1. **Consulta la oferta**: Visita el portal.\n\n1. **Selecciona el curso**: Elige una opción.\n\n1. **Inscríbete**: Completa el formulario.\n\n1. **Confirma la inscripción**: Guarda el comprobante.' }),
    ));
    expect(screen.getByText(/Verifica la gratuidad/)).toBeInTheDocument();
    expect(screen.getByText(/Consulta la oferta/)).toBeInTheDocument();
    expect(screen.getByText(/Selecciona el curso/)).toBeInTheDocument();
    expect(screen.getByText(/Inscríbete/)).toBeInTheDocument();
    expect(screen.getByText(/Confirma la inscripción/)).toBeInTheDocument();
    expect(screen.getAllByText(/Paso\s+[1-5]:/i)).toHaveLength(5);
  });

  it('presenta nombres de repositorios como lista informativa, no como pasos', () => {
    render(createElement(MemoryRouter, null,
      createElement(RichText, { text: '1. fullstack-ts-template\n2. paipa\n3. Portafolios\n4. Hackathon\n5. Proyecto_VISE\n6. PersonalDevs' }),
    ));
    expect(screen.getByText('fullstack-ts-template')).toBeInTheDocument();
    expect(screen.queryByText(/Paso 1:/)).not.toBeInTheDocument();
  });

  it('presenta lenguajes de programación como lista informativa', () => {
    render(createElement(MemoryRouter, null,
      createElement(RichText, { text: '1. Python: lenguaje general\n2. Java: lenguaje empresarial\n3. JavaScript: lenguaje web\n4. C++: lenguaje de sistemas\n5. Ruby: lenguaje dinámico' }),
    ));
    expect(screen.getByText(/Python/)).toBeInTheDocument();
    expect(screen.queryByText(/Paso 1:/)).not.toBeInTheDocument();
  });

  it('presenta documentos y requisitos como listas convencionales', () => {
    render(createElement(MemoryRouter, null,
      createElement(RichText, { text: 'Documentos:\n- Cédula\n- Certificado\n\nRequisitos:\n- Ser mayor de edad\n- Tener correo electrónico' }),
    ));
    expect(screen.getByText('Cédula')).toBeInTheDocument();
    expect(screen.getByText('Ser mayor de edad')).toBeInTheDocument();
  });
});


describe('numeración y sublistas', () => {
  it('mantiene cinco pasos en una sola lista con viñetas dentro del tercero', () => {
    render(createElement(MemoryRouter, null,
      createElement(RichText, { text: '### Enviar correo\n\n1. **Abre Gmail:** Inicia sesión.\n\n2. **Busca Redactar:** Haz clic.\n\n3. **Completa los campos:**\n   - Para\n   - Asunto\n   - Mensaje\n\n4. **Adjunta archivos:** Usa el clip.\n\n5. **Envía el correo:** Haz clic en Enviar.' }),
    ));
    const main = screen.getAllByRole('list').find((list) => list.tagName === 'OL')!;
    expect(Array.from(main.children).map((item) => item.getAttribute('value'))).toEqual(['1', '2', '3', '4', '5']);
    expect(main.children[2].querySelectorAll('ul > li')).toHaveLength(3);
    expect(screen.getByRole('heading', { name: 'Enviar correo' })).toBeInTheDocument();
    expect(screen.getByText('Paso 5:')).toBeInTheDocument();
  });
  it('conserva la numeración explícita al continuar una lista tras un párrafo', () => {
    render(createElement(MemoryRouter, null,
      createElement(RichText, { text: '1. Abre Gmail\n2. Busca Redactar\nNota importante.\n3. Completa los datos\n4. Envía el correo' }),
    ));
    const lists = screen.getAllByRole('list').filter((list) => list.tagName === 'OL');
    expect(lists).toHaveLength(2);
    expect(lists[1].children[0]).toHaveAttribute('value', '3');
    expect(lists[1].children[1]).toHaveAttribute('value', '4');
  });

});


describe('enlaces accesibles', () => {
  const show = (text: string) => render(createElement(MemoryRouter, null, createElement(RichText, { text })));
  it('convierte una URL plana en enlace y conserva el punto final', () => {
    show('Entra en https://web.whatsapp.com/.');
    const link = screen.getByRole('link', { name: /https:\/\/web\.whatsapp\.com/ });
    expect(link).toHaveAttribute('href', 'https://web.whatsapp.com/');
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    expect(link.parentElement?.textContent?.endsWith('.')).toBe(true);
  });
  it('reconoce enlaces dentro de negritas', () => {
    show('**https://mail.google.com/**');
    expect(screen.getByRole('link')).toHaveAttribute('href', 'https://mail.google.com/');
  });
  it('conserva enlaces Markdown e internos', () => {
    show('[Gmail](https://mail.google.com/) y [Trámites](/tramites)');
    expect(screen.getByRole('link', { name: /Gmail/ })).toHaveAttribute('href', 'https://mail.google.com/');
    expect(screen.getByRole('link', { name: 'Trámites' })).toHaveAttribute('href', '/tramites');
  });
  it('no crea enlaces con protocolos peligrosos o destinos ambiguos', () => {
    show('[Peligro](javascript:alert(1)) [Externo](//example.com) https://usuario:clave@example.com/');
    expect(screen.queryAllByRole('link')).toHaveLength(0);
  });
  it('mantiene los parámetros de consulta y la puntuación externa', () => {
    show('Consulta (https://example.com/ayuda?a=1&b=2).');
    expect(screen.getByRole('link')).toHaveAttribute('href', 'https://example.com/ayuda?a=1&b=2');
  });
});
