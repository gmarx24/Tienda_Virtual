/* MERCADO DIGITAL PERU - app.js */

import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';

// Supabase -> Settings -> API -> anon public -> pega tu clave ahi
const supabaseUrl = 'https://euxgdaefunufmotusopd.supabase.co';
const supabaseKey = 'sb_publishable_cz_sRw_xknU6FIcI7q4gbg_zdo63QbI'; // CAMBIA ESTO
const supabase = createClient(supabaseUrl, supabaseKey);

// 1. DATOS DE PRODUCTOS
const PRODUCTOS = {
  verduras: [
    { id: 'v1', emoji: '🥦', nombre: 'Brocoli',   precio: 2.50, unidad: 'por kg' },
    { id: 'v2', emoji: '🍅', nombre: 'Tomate',    precio: 1.80, unidad: 'por kg' },
    { id: 'v3', emoji: '🥕', nombre: 'Zanahoria', precio: 1.50, unidad: 'por kg' },
    { id: 'v4', emoji: '🧅', nombre: 'Cebolla',   precio: 2.00, unidad: 'por kg' },
    { id: 'v5', emoji: '🥬', nombre: 'Espinaca',  precio: 1.20, unidad: 'por atado' },
    { id: 'v6', emoji: '🌽', nombre: 'Choclo',    precio: 1.00, unidad: 'por unidad' },
  ],
  frutas: [
    { id: 'f1', emoji: '🍎', nombre: 'Manzana',   precio: 3.50, unidad: 'por kg' },
    { id: 'f2', emoji: '🍌', nombre: 'Platano',   precio: 1.80, unidad: 'por kg' },
    { id: 'f3', emoji: '🍊', nombre: 'Naranja',   precio: 2.20, unidad: 'por kg' },
    { id: 'f4', emoji: '🍇', nombre: 'Uva',       precio: 5.00, unidad: 'por kg' },
    { id: 'f5', emoji: '🥭', nombre: 'Mango',     precio: 2.80, unidad: 'por kg' },
  ],
  abarrotes: [
    { id: 'a1', emoji: '🧴', nombre: 'Aceite 1L',  precio: 6.50, unidad: 'por botella' },
    { id: 'a2', emoji: '🌾', nombre: 'Arroz 1kg',  precio: 3.80, unidad: 'por bolsa' },
    { id: 'a3', emoji: '🥚', nombre: 'Huevos',     precio: 0.50, unidad: 'por unidad' },
    { id: 'a4', emoji: '🫙', nombre: 'Azucar 1kg', precio: 2.90, unidad: 'por bolsa' },
    { id: 'a5', emoji: '🧂', nombre: 'Sal 1kg',    precio: 1.20, unidad: 'por bolsa' },
  ],
};

// 2. ESTADO GLOBAL
let carrito     = {};
let metodoPago  = null;
let comprobante = false;
let pedidos     = [];
let contPedidos = 0;

// 3. INICIALIZACION
function init() {
  renderProductos();

  const hoy = new Date();
  const fechaEl = document.getElementById('fecha-hoy');
  if (fechaEl) {
    fechaEl.textContent = hoy.toLocaleDateString('es-PE', {
      weekday: 'short', day: 'numeric', month: 'short',
    });
  }

  const params = new URLSearchParams(window.location.search);
  const esVendedor = params.get('vendedor') === '1';

  if (!esVendedor) {
    const sel = document.querySelector('.modo-selector');
    if (sel) sel.style.display = 'none';
    cambiarModo('cliente');
  } else {
    const sel = document.querySelector('.modo-selector');
    if (sel) sel.style.display = 'flex';
    cambiarModo('vendedor');
  }
}

document.addEventListener('DOMContentLoaded', init);

// 4. CATALOGO
function renderProductos() {
  Object.keys(PRODUCTOS).forEach((cat) => {
    const contenedor = document.getElementById('prods-' + cat);
    if (!contenedor) return;

    contenedor.innerHTML = PRODUCTOS[cat]
      .map((p) => `
        <div class="producto-card">
          <div class="prod-emoji">${p.emoji}</div>
          <div class="prod-info">
            <div class="prod-nombre">${p.nombre}</div>
            <div class="prod-unidad">${p.unidad}</div>
            <div class="prod-precio">S/ ${p.precio.toFixed(2)}</div>
          </div>
          <div class="contador">
            <button class="btn-cnt" onclick="cambiarCantidad('${p.id}', -1)">-</button>
            <span class="cnt-num" id="cnt-${p.id}">${carrito[p.id] || 0}</span>
            <button class="btn-cnt" onclick="cambiarCantidad('${p.id}', 1)">+</button>
          </div>
        </div>`)
      .join('');
  });
}

function getProd(id) {
  for (const cat of Object.values(PRODUCTOS)) {
    const prod = cat.find((x) => x.id === id);
    if (prod) return prod;
  }
  return null;
}

// 5. CARRITO
function cambiarCantidad(id, delta) {
  const actual = carrito[id] || 0;
  const nuevo  = Math.max(0, actual + delta);

  if (nuevo === 0) delete carrito[id];
  else carrito[id] = nuevo;

  const el = document.getElementById('cnt-' + id);
  if (el) el.textContent = nuevo;

  actualizarBadge();
}

function actualizarBadge() {
  const total = Object.values(carrito).reduce((a, b) => a + b, 0);
  const badge = document.getElementById('badge-carrito');
  if (badge) badge.textContent = total;
}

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

function renderCarrito() {
  const ids     = Object.keys(carrito);
  const elVacio = document.getElementById('carr-vacio');
  const elItems = document.getElementById('carr-items');
  const elConf  = document.getElementById('confirmacion');

  elConf.classList.remove('visible');

  if (ids.length === 0) {
    elVacio.style.display = 'block';
    elItems.style.display = 'none';
    return;
  }

  elVacio.style.display = 'none';
  elItems.style.display = 'block';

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
          <div class="nom">${p.nombre} x ${q}</div>
          <div class="sub">S/ ${p.precio.toFixed(2)} c/u</div>
        </div>
        <div class="precio">S/ ${sub.toFixed(2)}</div>
        <button class="btn-quitar" onclick="quitarItem('${id}')">x</button>
      </div>`;
  });

  document.getElementById('lista-carr').innerHTML = html;
  document.getElementById('total-monto').textContent = 'S/ ' + total.toFixed(2);
  validarConfirmar();
}

function quitarItem(id) {
  delete carrito[id];
  actualizarBadge();
  const el = document.getElementById('cnt-' + id);
  if (el) el.textContent = 0;
  renderCarrito();
}

// 6. PAGO
function seleccionarPago(tipo) {
  metodoPago = tipo;

  document.getElementById('op-yape').classList.toggle('seleccionado',    tipo === 'yape');
  document.getElementById('op-entrega').classList.toggle('seleccionado', tipo === 'entrega');
  document.getElementById('yape-box').classList.toggle('visible',  tipo === 'yape');
  document.getElementById('comp-area').classList.toggle('visible', tipo === 'yape');

  if (tipo === 'entrega') {
    comprobante = true;
    document.getElementById('comp-ok').classList.remove('visible');
    document.getElementById('comp-area').classList.remove('visible');
  } else {
    comprobante = false;
  }

  validarConfirmar();
}

function comprobanteSubido() {
  comprobante = true;
  document.getElementById('comp-area').classList.remove('visible');
  document.getElementById('comp-ok').classList.add('visible');
  validarConfirmar();
}

function validarConfirmar() {
  const listo = Object.keys(carrito).length > 0 && metodoPago !== null && comprobante;
  document.getElementById('btn-confirmar').disabled = !listo;
}

// 7. PEDIDO - CONFIRMAR Y NUEVO
async function confirmarPedido() {
  contPedidos++;
  const ahora = new Date();
  const hora  = ahora.getHours() + ':' + String(ahora.getMinutes()).padStart(2, '0');

  const itemsCopy = { ...carrito };
  let total = 0;
  Object.keys(itemsCopy).forEach((id) => {
    total += getProd(id).precio * itemsCopy[id];
  });

  const { data, error } = await supabase
    .from('pedidos')
    .insert([{
      hora,
      items:  itemsCopy,
      total,
      pago:   metodoPago,
      pagado: metodoPago !== 'entrega',
      estado: 'pendiente',
    }])
    .select()
    .single();

  if (error) {
    console.error('Error al guardar pedido:', error.message);
    alert('Hubo un error al registrar tu pedido. Intenta nuevamente.');
    return;
  }

  const num = '#' + String(data.id).padStart(3, '0');

  document.getElementById('num-pedido').textContent = num;
  document.getElementById('estado-conf').textContent =
    metodoPago === 'yape'
      ? 'Pago recibido - esperando confirmacion'
      : 'Pagas al recoger tu pedido';

  document.getElementById('carr-items').style.display = 'none';
  document.getElementById('carr-vacio').style.display = 'none';
  document.getElementById('confirmacion').classList.add('visible');

  resetearCarrito();
}

function resetearCarrito() {
  carrito     = {};
  metodoPago  = null;
  comprobante = false;
  actualizarBadge();
  document.querySelectorAll('[id^="cnt-"]').forEach((el) => (el.textContent = 0));
}

function nuevoPedido() {
  document.getElementById('confirmacion').classList.remove('visible');
  document.getElementById('comp-ok').classList.remove('visible');
  document.getElementById('op-yape').classList.remove('seleccionado');
  document.getElementById('op-entrega').classList.remove('seleccionado');
  document.getElementById('yape-box').classList.remove('visible');
  document.getElementById('comp-area').classList.remove('visible');

  const tabs = document.querySelectorAll('#tabs-cliente .tab');
  tabs.forEach((t) => t.classList.remove('activo'));
  tabs[0].classList.add('activo');
  document.querySelectorAll('#vista-cliente .seccion').forEach((s) =>
    s.classList.remove('visible')
  );
  document.getElementById('tab-catalogo').classList.add('visible');
}

// 8. PANEL VENDEDOR
const ESTADO_BADGE = {
  pendiente: 'e-pendiente', proceso: 'e-proceso',
  listo: 'e-listo',         entregado: 'e-entregado',
};
const ESTADO_TEXTO = {
  pendiente: 'Pendiente', proceso: 'En proceso',
  listo: 'Listo',         entregado: 'Entregado',
};

function mostrarAlerta() {
  const al = document.getElementById('alerta-nuevo');
  if (!al) return;
  al.classList.add('visible');
  setTimeout(() => al.classList.remove('visible'), 4000);
}

async function actualizarPanel() {
  const cont = document.getElementById('lista-pedidos');
  if (!cont) return;

  const { data, error } = await supabase
    .from('pedidos')
    .select('*')
    .order('id', { ascending: false });

  if (error) {
    console.error('Error al cargar pedidos:', error.message);
    cont.innerHTML = '<div style="color:red;padding:16px">Error al cargar pedidos</div>';
    return;
  }

  pedidos = data;

  if (pedidos.length === 0) {
    cont.innerHTML = `
      <div class="empty-pedidos">
        <div class="ico">📋</div>
        <div class="tit">Sin pedidos aun</div>
        <div class="sub">Los pedidos del cliente apareceran aqui</div>
      </div>`;
  } else {
    cont.innerHTML = pedidos.map((p, idx) => buildPedidoHTML(p, idx)).join('');
  }

  const pendientes = pedidos.filter(
    (p) => p.estado === 'pendiente' || p.estado === 'proceso'
  ).length;
  const badge = document.getElementById('badge-pend');
  if (badge) badge.textContent = pendientes + (pendientes === 1 ? ' pendiente' : ' pendientes');

  actualizarResumen();
}

function buildPedidoHTML(p, idx) {
  const itemsHTML = Object.keys(p.items || {})
    .map((id) => {
      const prod = getProd(id);
      if (!prod) return '';
      const sub = (prod.precio * p.items[id]).toFixed(2);
      return `<div class="p-item">
                <span>${prod.emoji} ${prod.nombre} x ${p.items[id]}</span>
                <span>S/ ${sub}</span>
              </div>`;
    }).join('');

  let botonesHTML = '';
  if (p.estado !== 'entregado') {
    botonesHTML = `<div class="acciones">
      ${p.estado === 'pendiente' ? `<button class="btn-acc btn-proceso"   onclick="avanzar(${p.id},'proceso')">En proceso</button>` : ''}
      ${p.estado === 'proceso'   ? `<button class="btn-acc btn-listo"     onclick="avanzar(${p.id},'listo')">Marcar listo</button>` : ''}
      ${p.estado === 'listo'     ? `<button class="btn-acc btn-entregado" onclick="avanzar(${p.id},'entregado')">Entregado</button>` : ''}
      ${p.estado === 'pendiente' ? `<button class="btn-acc btn-listo"     onclick="avanzar(${p.id},'listo')">Listo directo</button>` : ''}
    </div>`;
  }

  const pagoTexto = p.pago === 'yape' ? 'Yape' : 'Contra entrega';
  const num = '#' + String(p.id).padStart(3, '0');

  return `
    <div class="pedido-card">
      <div class="pedido-top">
        <div>
          <div class="p-num">Pedido ${num}</div>
          <div class="p-hora">${p.hora}</div>
        </div>
        <span class="estado-badge ${ESTADO_BADGE[p.estado]}">${ESTADO_TEXTO[p.estado]}</span>
      </div>
      <div class="pedido-body">${itemsHTML}</div>
      <div class="pedido-foot">
        <div class="pago-info">
          <div class="pago-dot ${p.pagado ? 'pagado' : 'pendiente'}"></div>
          <span>${pagoTexto}${p.pagado ? ' - Pagado' : ' - Pendiente'}</span>
        </div>
        <div class="p-total">S/ ${p.total.toFixed(2)}</div>
      </div>
      ${botonesHTML}
    </div>`;
}

async function avanzar(id, estado) {
  const { error } = await supabase
    .from('pedidos')
    .update({ estado })
    .eq('id', id);

  if (error) {
    console.error('Error al actualizar estado:', error.message);
    return;
  }
  actualizarPanel();
}

// 9. RESUMEN DEL DIA
function actualizarResumen() {
  const totalVentas = pedidos.reduce((a, p) => a + p.total, 0);
  const entregados  = pedidos.filter((p) => p.estado === 'entregado').length;
  const cobradoYape = pedidos
    .filter((p) => p.pagado && p.pago === 'yape')
    .reduce((a, p) => a + p.total, 0);

  const grid = document.getElementById('resumen-grid');
  if (grid) {
    grid.innerHTML = `
      <div class="res-card"><div class="res-num">${pedidos.length}</div><div class="res-lbl">Pedidos totales</div></div>
      <div class="res-card"><div class="res-num">S/ ${totalVentas.toFixed(2)}</div><div class="res-lbl">Ventas del dia</div></div>
      <div class="res-card"><div class="res-num">${entregados}</div><div class="res-lbl">Entregados</div></div>
      <div class="res-card"><div class="res-num">S/ ${cobradoYape.toFixed(2)}</div><div class="res-lbl">Cobrado por Yape</div></div>`;
  }

  const conteo = {};
  pedidos.forEach((p) => {
    Object.keys(p.items || {}).forEach((id) => {
      const prod = getProd(id);
      if (prod) conteo[prod.nombre] = (conteo[prod.nombre] || 0) + p.items[id];
    });
  });

  const sorted = Object.entries(conteo).sort((a, b) => b[1] - a[1]).slice(0, 5);
  const topEl = document.getElementById('top-prods');
  if (topEl) {
    topEl.innerHTML = sorted.length === 0
      ? '<div style="font-size:13px;color:var(--text-hint);padding:10px 0;">Sin datos aun</div>'
      : sorted.map(([nom, q]) => `
          <div class="top-item">
            <span class="nom">${nom}</span>
            <span class="qty">${q} uds.</span>
          </div>`).join('');
  }
}

// 10. NAVEGACION
function cambiarTab(tab, el, modo) {
  const tabsId  = modo === 'cliente' ? 'tabs-cliente'  : 'tabs-vendedor';
  const vistaId = modo === 'cliente' ? 'vista-cliente' : 'vista-vendedor';

  document.querySelectorAll('#' + tabsId + ' .tab').forEach((t) => t.classList.remove('activo'));
  el.classList.add('activo');
  document.querySelectorAll('#' + vistaId + ' .seccion').forEach((s) => s.classList.remove('visible'));
  document.getElementById('tab-' + tab).classList.add('visible');

  if (tab === 'carrito') renderCarrito();
}

function cambiarModo(modo) {
  document.getElementById('modo-cliente').classList.toggle('activo',  modo === 'cliente');
  document.getElementById('modo-vendedor').classList.toggle('activo', modo === 'vendedor');
  document.getElementById('vista-cliente').style.display  = modo === 'cliente'  ? 'block' : 'none';
  document.getElementById('vista-vendedor').style.display = modo === 'vendedor' ? 'block' : 'none';

  if (modo === 'vendedor') actualizarPanel();
}

// 11. UTILIDADES
function toggleSwitch(id) {
  document.getElementById(id).classList.toggle('on');
}

// EXPONER FUNCIONES AL HTML (obligatorio con type="module")
window.cambiarCantidad   = cambiarCantidad;
window.irCarrito         = irCarrito;
window.quitarItem        = quitarItem;
window.seleccionarPago   = seleccionarPago;
window.comprobanteSubido = comprobanteSubido;
window.confirmarPedido   = confirmarPedido;
window.nuevoPedido       = nuevoPedido;
window.avanzar           = avanzar;
window.cambiarTab        = cambiarTab;
window.cambiarModo       = cambiarModo;
window.toggleSwitch      = toggleSwitch;
