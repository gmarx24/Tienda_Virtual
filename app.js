/* ============================================================
   MERCADO DIGITAL PERÚ — app.js
   Organización:
   1. Datos de productos
   2. Estado global
   3. Inicialización
   4. Catálogo — render de productos
   5. Carrito — lógica y render
   6. Pago — selección y comprobante
   7. Pedido — confirmar y nuevo
   8. Panel vendedor — render y acciones
   9. Resumen del día
   10. Navegación (tabs y modos)
   11. Utilidades
============================================================ */


/* ------------------------------------------------------------
   1. DATOS DE PRODUCTOS
   Edita aquí los productos, precios y unidades de tu puesto.
   Categorías disponibles: verduras, frutas, abarrotes
   Puedes agregar más categorías replicando la estructura.
------------------------------------------------------------ */
const PRODUCTOS = {
  verduras: [
    { id: 'v1', emoji: '🥦', nombre: 'Brócoli',   precio: 2.50, unidad: 'por kg' },
    { id: 'v2', emoji: '🍅', nombre: 'Tomate',    precio: 1.80, unidad: 'por kg' },
    { id: 'v3', emoji: '🥕', nombre: 'Zanahoria', precio: 1.50, unidad: 'por kg' },
    { id: 'v4', emoji: '🧅', nombre: 'Cebolla',   precio: 2.00, unidad: 'por kg' },
    { id: 'v5', emoji: '🥬', nombre: 'Espinaca',  precio: 1.20, unidad: 'por atado' },
    { id: 'v6', emoji: '🌽', nombre: 'Choclo',    precio: 1.00, unidad: 'por unidad' },
  ],
  frutas: [
    { id: 'f1', emoji: '🍎', nombre: 'Manzana',   precio: 3.50, unidad: 'por kg' },
    { id: 'f2', emoji: '🍌', nombre: 'Plátano',   precio: 1.80, unidad: 'por kg' },
    { id: 'f3', emoji: '🍊', nombre: 'Naranja',   precio: 2.20, unidad: 'por kg' },
    { id: 'f4', emoji: '🍇', nombre: 'Uva',       precio: 5.00, unidad: 'por kg' },
    { id: 'f5', emoji: '🥭', nombre: 'Mango',     precio: 2.80, unidad: 'por kg' },
  ],
  abarrotes: [
    { id: 'a1', emoji: '🛢️', nombre: 'Aceite 1L',  precio: 6.50, unidad: 'por botella' },
    { id: 'a2', emoji: '🌾', nombre: 'Arroz 1kg',  precio: 3.80, unidad: 'por bolsa' },
    { id: 'a3', emoji: '🥚', nombre: 'Huevos',     precio: 0.50, unidad: 'por unidad' },
    { id: 'a4', emoji: '🫙', nombre: 'Azúcar 1kg', precio: 2.90, unidad: 'por bolsa' },
    { id: 'a5', emoji: '🧂', nombre: 'Sal 1kg',    precio: 1.20, unidad: 'por bolsa' },
  ],
};


/* ------------------------------------------------------------
   2. ESTADO GLOBAL
   Variables que guardan el estado actual de la app.
------------------------------------------------------------ */
let carrito     = {};   // { id: cantidad }
let metodoPago  = null; // 'yape' | 'entrega'
let comprobante = false;
let pedidos     = [];   // Array de pedidos confirmados
let contPedidos = 0;    // Contador para generar número de pedido


/* ------------------------------------------------------------
   3. INICIALIZACIÓN
   Se ejecuta cuando carga la página.
------------------------------------------------------------ */
function init() {
  renderProductos();
  actualizarPanel();

  // Mostrar fecha en el panel del vendedor
  const hoy = new Date();
  const fechaEl = document.getElementById('fecha-hoy');
  if (fechaEl) {
    fechaEl.textContent = hoy.toLocaleDateString('es-PE', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
    });
  }
}

// Ejecutar al cargar el DOM
document.addEventListener('DOMContentLoaded', init);


/* ------------------------------------------------------------
   4. CATÁLOGO — RENDER DE PRODUCTOS
   Genera las tarjetas de productos por categoría.
------------------------------------------------------------ */

/**
 * Renderiza todos los productos en sus contenedores HTML.
 */
function renderProductos() {
  Object.keys(PRODUCTOS).forEach((cat) => {
    const contenedor = document.getElementById('prods-' + cat);
    if (!contenedor) return;

    contenedor.innerHTML = PRODUCTOS[cat]
      .map(
        (p) => `
        <div class="producto-card">
          <div class="prod-emoji">${p.emoji}</div>
          <div class="prod-info">
            <div class="prod-nombre">${p.nombre}</div>
            <div class="prod-unidad">${p.unidad}</div>
            <div class="prod-precio">S/ ${p.precio.toFixed(2)}</div>
          </div>
          <div class="contador">
            <button class="btn-cnt" onclick="cambiarCantidad('${p.id}', -1)">−</button>
            <span class="cnt-num" id="cnt-${p.id}">${carrito[p.id] || 0}</span>
            <button class="btn-cnt" onclick="cambiarCantidad('${p.id}', 1)">+</button>
          </div>
        </div>`
      )
      .join('');
  });
}

/**
 * Busca un producto por su ID en todas las categorías.
 * @param {string} id
 * @returns {object|null}
 */
function getProd(id) {
  for (const cat of Object.values(PRODUCTOS)) {
    const prod = cat.find((x) => x.id === id);
    if (prod) return prod;
  }
  return null;
}


/* ------------------------------------------------------------
   5. CARRITO — LÓGICA Y RENDER
------------------------------------------------------------ */

/**
 * Incrementa o decrementa la cantidad de un producto en el carrito.
 * @param {string} id   - ID del producto
 * @param {number} delta - +1 o -1
 */
function cambiarCantidad(id, delta) {
  const actual = carrito[id] || 0;
  const nuevo  = Math.max(0, actual + delta);

  if (nuevo === 0) {
    delete carrito[id];
  } else {
    carrito[id] = nuevo;
  }

  // Actualizar número visible en el catálogo
  const el = document.getElementById('cnt-' + id);
  if (el) el.textContent = nuevo;

  actualizarBadge();
}

/**
 * Actualiza el badge del carrito en el topbar.
 */
function actualizarBadge() {
  const total = Object.values(carrito).reduce((a, b) => a + b, 0);
  const badge = document.getElementById('badge-carrito');
  if (badge) badge.textContent = total;
}

/**
 * Navega al tab del carrito.
 */
function irCarrito() {
  const tabs = document.querySelectorAll('#tabs-cliente .tab');
  tabs.forEach((t) => t.classList.remove('activo'));
  tabs[1].classList.add('activo');
  document.querySelectorAll('#vista-cliente .seccion').forEach((s) =>
    s.classList.remove('visible')
  );
  document.getElementById('tab-carrito').classList.add('visible');
  renderCarrito();
}

/**
 * Renderiza el contenido del carrito.
 * Muestra estado vacío, lista de items o confirmación según corresponda.
 */
function renderCarrito() {
  const ids        = Object.keys(carrito);
  const elVacio    = document.getElementById('carr-vacio');
  const elItems    = document.getElementById('carr-items');
  const elConf     = document.getElementById('confirmacion');

  elConf.classList.remove('visible');

  if (ids.length === 0) {
    elVacio.style.display = 'block';
    elItems.style.display  = 'none';
    return;
  }

  elVacio.style.display = 'none';
  elItems.style.display  = 'block';

  let total = 0;
  let html  = '';

  ids.forEach((id) => {
    const p   = getProd(id);
    const q   = carrito[id];
    const sub = p.precio * q;
    total += sub;

    html += `
      <div class="item-carr">
        <div class="emoji">${p.emoji}</div>
        <div class="info">
          <div class="nom">${p.nombre} × ${q}</div>
          <div class="sub">S/ ${p.precio.toFixed(2)} c/u</div>
        </div>
        <div class="precio">S/ ${sub.toFixed(2)}</div>
        <button class="btn-quitar" onclick="quitarItem('${id}')">×</button>
      </div>`;
  });

  document.getElementById('lista-carr').innerHTML  = html;
  document.getElementById('total-monto').textContent = 'S/ ' + total.toFixed(2);

  validarConfirmar();
}

/**
 * Elimina un producto del carrito.
 * @param {string} id
 */
function quitarItem(id) {
  delete carrito[id];
  actualizarBadge();

  // Resetear contador en el catálogo
  const el = document.getElementById('cnt-' + id);
  if (el) el.textContent = 0;

  renderCarrito();
}


/* ------------------------------------------------------------
   6. PAGO — SELECCIÓN Y COMPROBANTE
------------------------------------------------------------ */

/**
 * Selecciona el método de pago y muestra las instrucciones correspondientes.
 * @param {'yape'|'entrega'} tipo
 */
function seleccionarPago(tipo) {
  metodoPago = tipo;

  // Resaltar opción seleccionada
  document.getElementById('op-yape').classList.toggle('seleccionado',    tipo === 'yape');
  document.getElementById('op-entrega').classList.toggle('seleccionado', tipo === 'entrega');

  // Mostrar/ocultar instrucciones de Yape
  document.getElementById('yape-box').classList.toggle('visible',  tipo === 'yape');
  document.getElementById('comp-area').classList.toggle('visible', tipo === 'yape');

  if (tipo === 'entrega') {
    // Contra entrega no necesita comprobante
    comprobante = true;
    document.getElementById('comp-ok').classList.remove('visible');
    document.getElementById('comp-area').classList.remove('visible');
  } else {
    comprobante = false;
  }

  validarConfirmar();
}

/**
 * Marca el comprobante como subido y habilita el botón de confirmar.
 */
function comprobanteSubido() {
  comprobante = true;
  document.getElementById('comp-area').classList.remove('visible');
  document.getElementById('comp-ok').classList.add('visible');
  validarConfirmar();
}

/**
 * Habilita o deshabilita el botón de confirmar según el estado del carrito.
 */
function validarConfirmar() {
  const tieneItems = Object.keys(carrito).length > 0;
  const tienePago  = metodoPago !== null;
  const listo      = tieneItems && tienePago && comprobante;

  document.getElementById('btn-confirmar').disabled = !listo;
}


/* ------------------------------------------------------------
   7. PEDIDO — CONFIRMAR Y NUEVO
------------------------------------------------------------ */

/**
 * Confirma el pedido:
 * - Genera número de pedido
 * - Guarda en el array de pedidos
 * - Muestra pantalla de confirmación
 * - Notifica al panel del vendedor
 */
function confirmarPedido() {
  contPedidos++;
  const num   = '#' + String(contPedidos).padStart(3, '0');
  const ahora = new Date();
  const hora  = ahora.getHours() + ':' + String(ahora.getMinutes()).padStart(2, '0');

  // Copiar carrito actual
  const itemsCopy = { ...carrito };
  let total = 0;
  Object.keys(itemsCopy).forEach((id) => {
    total += getProd(id).precio * itemsCopy[id];
  });

  // Registrar pedido
  pedidos.unshift({
    num,
    hora,
    items:  itemsCopy,
    total,
    pago:   metodoPago,
    pagado: metodoPago === 'entrega' ? false : comprobante,
    estado: 'pendiente',
  });

  // Mostrar número de pedido
  document.getElementById('num-pedido').textContent = num;

  // Mostrar mensaje de estado de pago
  document.getElementById('estado-conf').textContent =
    metodoPago === 'yape'
      ? '✅ Pago recibido — esperando confirmación'
      : '💵 Pagas al recoger tu pedido';

  // Ocultar items y mostrar confirmación
  document.getElementById('carr-items').style.display = 'none';
  document.getElementById('carr-vacio').style.display = 'none';
  document.getElementById('confirmacion').classList.add('visible');

  // Limpiar estado
  resetearCarrito();

  // Actualizar panel del vendedor
  mostrarAlerta();
  actualizarPanel();
}

/**
 * Limpia el carrito y resetea los contadores del catálogo.
 */
function resetearCarrito() {
  carrito     = {};
  metodoPago  = null;
  comprobante = false;
  actualizarBadge();
  document.querySelectorAll('[id^="cnt-"]').forEach((el) => (el.textContent = 0));
}

/**
 * Vuelve al catálogo para hacer un nuevo pedido.
 */
function nuevoPedido() {
  // Ocultar confirmación
  document.getElementById('confirmacion').classList.remove('visible');

  // Limpiar UI de pago
  document.getElementById('comp-ok').classList.remove('visible');
  document.getElementById('op-yape').classList.remove('seleccionado');
  document.getElementById('op-entrega').classList.remove('seleccionado');
  document.getElementById('yape-box').classList.remove('visible');
  document.getElementById('comp-area').classList.remove('visible');

  // Volver al catálogo
  const tabs = document.querySelectorAll('#tabs-cliente .tab');
  tabs.forEach((t) => t.classList.remove('activo'));
  tabs[0].classList.add('activo');
  document.querySelectorAll('#vista-cliente .seccion').forEach((s) =>
    s.classList.remove('visible')
  );
  document.getElementById('tab-catalogo').classList.add('visible');
}


/* ------------------------------------------------------------
   8. PANEL VENDEDOR — RENDER Y ACCIONES
------------------------------------------------------------ */

// Mapas de clases CSS y textos para cada estado
const ESTADO_BADGE = {
  pendiente:  'e-pendiente',
  proceso:    'e-proceso',
  listo:      'e-listo',
  entregado:  'e-entregado',
};

const ESTADO_TEXTO = {
  pendiente:  '⏳ Pendiente',
  proceso:    '⚙️ En proceso',
  listo:      '✅ Listo',
  entregado:  '📦 Entregado',
};

/**
 * Muestra la alerta de nuevo pedido en el panel del vendedor.
 */
function mostrarAlerta() {
  const al = document.getElementById('alerta-nuevo');
  al.classList.add('visible');
  setTimeout(() => al.classList.remove('visible'), 4000);
}

/**
 * Re-renderiza la lista de pedidos en el panel del vendedor.
 */
function actualizarPanel() {
  const cont = document.getElementById('lista-pedidos');
  if (!cont) return;

  if (pedidos.length === 0) {
    cont.innerHTML = `
      <div class="empty-pedidos">
        <div class="ico">📋</div>
        <div class="tit">Sin pedidos aún</div>
        <div class="sub">Los pedidos del cliente aparecerán aquí</div>
      </div>`;
  } else {
    cont.innerHTML = pedidos.map((p, idx) => buildPedidoHTML(p, idx)).join('');
  }

  // Actualizar contador de pendientes
  const pendientes = pedidos.filter(
    (p) => p.estado === 'pendiente' || p.estado === 'proceso'
  ).length;

  const badge = document.getElementById('badge-pend');
  if (badge) {
    badge.textContent = pendientes + (pendientes === 1 ? ' pendiente' : ' pendientes');
  }

  actualizarResumen();
}

/**
 * Construye el HTML de una tarjeta de pedido.
 * @param {object} p   - Objeto pedido
 * @param {number} idx - Índice en el array de pedidos
 * @returns {string}
 */
function buildPedidoHTML(p, idx) {
  // Items del pedido
  const itemsHTML = Object.keys(p.items)
    .map((id) => {
      const prod = getProd(id);
      const sub  = (prod.precio * p.items[id]).toFixed(2);
      return `<div class="p-item">
                <span>${prod.emoji} ${prod.nombre} × ${p.items[id]}</span>
                <span>S/ ${sub}</span>
              </div>`;
    })
    .join('');

  // Botones de acción según estado actual
  let botonesHTML = '';
  if (p.estado !== 'entregado') {
    botonesHTML = `<div class="acciones">
      ${p.estado === 'pendiente' ? `<button class="btn-acc btn-proceso"   onclick="avanzar(${idx},'proceso')">En proceso</button>` : ''}
      ${p.estado === 'proceso'   ? `<button class="btn-acc btn-listo"     onclick="avanzar(${idx},'listo')">Marcar listo</button>` : ''}
      ${p.estado === 'listo'     ? `<button class="btn-acc btn-entregado" onclick="avanzar(${idx},'entregado')">Entregado ✓</button>` : ''}
      ${p.estado === 'pendiente' ? `<button class="btn-acc btn-listo"     onclick="avanzar(${idx},'listo')">Listo directo</button>` : ''}
    </div>`;
  }

  const pagoTexto = p.pago === 'yape' ? 'Yape' : 'Contra entrega';

  return `
    <div class="pedido-card">
      <div class="pedido-top">
        <div>
          <div class="p-num">Pedido ${p.num}</div>
          <div class="p-hora">${p.hora}</div>
        </div>
        <span class="estado-badge ${ESTADO_BADGE[p.estado]}">${ESTADO_TEXTO[p.estado]}</span>
      </div>
      <div class="pedido-body">${itemsHTML}</div>
      <div class="pedido-foot">
        <div class="pago-info">
          <div class="pago-dot ${p.pagado ? 'pagado' : 'pendiente'}"></div>
          <span>${pagoTexto}${p.pagado ? ' · Pagado' : ' · Pendiente'}</span>
        </div>
        <div class="p-total">S/ ${p.total.toFixed(2)}</div>
      </div>
      ${botonesHTML}
    </div>`;
}

/**
 * Avanza el estado de un pedido.
 * @param {number} idx    - Índice en el array de pedidos
 * @param {string} estado - Nuevo estado
 */
function avanzar(idx, estado) {
  pedidos[idx].estado = estado;
  actualizarPanel();
}


/* ------------------------------------------------------------
   9. RESUMEN DEL DÍA
------------------------------------------------------------ */

/**
 * Actualiza las tarjetas de métricas y el ranking de productos.
 */
function actualizarResumen() {
  const totalVentas = pedidos.reduce((a, p) => a + p.total, 0);
  const entregados  = pedidos.filter((p) => p.estado === 'entregado').length;
  const cobradoYape = pedidos
    .filter((p) => p.pagado && p.pago === 'yape')
    .reduce((a, p) => a + p.total, 0);

  const grid = document.getElementById('resumen-grid');
  if (grid) {
    grid.innerHTML = `
      <div class="res-card">
        <div class="res-num">${pedidos.length}</div>
        <div class="res-lbl">Pedidos totales</div>
      </div>
      <div class="res-card">
        <div class="res-num">S/ ${totalVentas.toFixed(2)}</div>
        <div class="res-lbl">Ventas del día</div>
      </div>
      <div class="res-card">
        <div class="res-num">${entregados}</div>
        <div class="res-lbl">Entregados</div>
      </div>
      <div class="res-card">
        <div class="res-num">S/ ${cobradoYape.toFixed(2)}</div>
        <div class="res-lbl">Cobrado por Yape</div>
      </div>`;
  }

  // Conteo de unidades por producto
  const conteo = {};
  pedidos.forEach((p) => {
    Object.keys(p.items).forEach((id) => {
      const prod = getProd(id);
      conteo[prod.nombre] = (conteo[prod.nombre] || 0) + p.items[id];
    });
  });

  const sorted = Object.entries(conteo)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  const topEl = document.getElementById('top-prods');
  if (topEl) {
    topEl.innerHTML =
      sorted.length === 0
        ? '<div style="font-size:13px;color:var(--text-hint);padding:10px 0;">Sin datos aún</div>'
        : sorted
            .map(
              ([nom, q]) => `
              <div class="top-item">
                <span class="nom">${nom}</span>
                <span class="qty">${q} uds.</span>
              </div>`
            )
            .join('');
  }
}


/* ------------------------------------------------------------
   10. NAVEGACIÓN (TABS Y MODOS)
------------------------------------------------------------ */

/**
 * Cambia el tab activo dentro de una vista (cliente o vendedor).
 * @param {string} tab    - ID del tab destino (sin prefijo 'tab-')
 * @param {Element} el    - Elemento del tab clickeado
 * @param {'cliente'|'vendedor'} modo
 */
function cambiarTab(tab, el, modo) {
  const tabsId = modo === 'cliente' ? 'tabs-cliente' : 'tabs-vendedor';
  const vistaId = modo === 'cliente' ? 'vista-cliente' : 'vista-vendedor';

  document.querySelectorAll('#' + tabsId + ' .tab').forEach((t) =>
    t.classList.remove('activo')
  );
  el.classList.add('activo');

  document.querySelectorAll('#' + vistaId + ' .seccion').forEach((s) =>
    s.classList.remove('visible')
  );
  document.getElementById('tab-' + tab).classList.add('visible');

  // Re-render del carrito al entrar
  if (tab === 'carrito') renderCarrito();
}

/**
 * Alterna entre la vista del cliente y la del vendedor.
 * @param {'cliente'|'vendedor'} modo
 */
function cambiarModo(modo) {
  document.getElementById('modo-cliente').classList.toggle('activo',  modo === 'cliente');
  document.getElementById('modo-vendedor').classList.toggle('activo', modo === 'vendedor');

  document.getElementById('vista-cliente').style.display  = modo === 'cliente'  ? 'block' : 'none';
  document.getElementById('vista-vendedor').style.display = modo === 'vendedor' ? 'block' : 'none';

  if (modo === 'vendedor') actualizarPanel();
}


/* ------------------------------------------------------------
   11. UTILIDADES
------------------------------------------------------------ */

/**
 * Alterna el estado de un switch (on/off) en la sección de ajustes.
 * @param {string} id - ID del elemento switch
 */
function toggleSwitch(id) {
  document.getElementById(id).classList.toggle('on');
}


// Cambia esto según quien use la página
const params = new URLSearchParams(window.location.search);
const esVendedor = params.get('vendedor') === '1';

if (!esVendedor) {
  document.querySelector('.modo-selector').style.display = 'none';
  cambiarModo('cliente');
} else {
  document.querySelector('.modo-selector').style.display = 'flex';
  cambiarModo('vendedor');
}