/**
 * ALU SIMULADOR EDUCATIVO — scripts.js
 * Lógica modular para simulador de 8 bits.
 * Organización: constantes → utilidades → estado → render → ALU → eventos
 */

'use strict';

/* ============================================================
   1. CONSTANTES GLOBALES
   ============================================================ */

const BITS   = 8;
const MASK   = 0xFF;        // 255  — máscara de 8 bits sin signo
const SIGN   = 0x80;        // 128  — bit de signo (MSB)
const MAX_UINT = 255;       // valor máximo sin signo
const MIN_INT  = -128;      // valor mínimo con signo
const MAX_INT  =  127;      // valor máximo con signo

/* ============================================================
   2. FUNCIONES AUXILIARES
   ============================================================ */

/** Convierte cualquier valor a un entero, devuelve 0 si no es válido. */
function clampToInt(value) {
  const n = parseInt(value, 10);
  return isNaN(n) ? 0 : n;
}

/** Convierte n a un entero sin signo de 8 bits (0–255). */
function toUint8(n) {
  return ((n >>> 0) & MASK);
}

/** Interpreta n como entero con signo de 8 bits (-128 a 127). */
function toInt8(n) {
  const u = toUint8(n);
  return (u & SIGN) ? (u - 256) : u;
}

/** Convierte n a cadena binaria de 8 dígitos con ceros a la izquierda. */
function toBin8(n) {
  return (toUint8(n) >>> 0).toString(2).padStart(BITS, '0');
}

/** Convierte n a hexadecimal en formato 0xNN. */
function toHex8(n) {
  return '0x' + toUint8(n).toString(16).toUpperCase().padStart(2, '0');
}

/** Genera un número entero aleatorio en el rango [min, max]. */
function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

/** Genera un id único para cada registro. */
function generateId() {
  return 'r_' + Date.now() + '_' + Math.floor(Math.random() * 1000);
}

/* ============================================================
   3. ESTADO DE LA APLICACIÓN
   ============================================================ */

/** Array de objetos { id, name, value } que representa los registros actuales. */
let registers = [];

/** Operación ALU actualmente seleccionada. */
let currentOp = 'ADD';

/* ============================================================
   4. GESTIÓN DE REGISTROS
   ============================================================ */

/**
 * Añade un nuevo registro al estado y actualiza la vista.
 * @param {string} name  — nombre del registro (por defecto R0, R1, …)
 * @param {number} value — valor inicial (0-255)
 */
function addRegister(name, value) {
  const index = registers.length;
  const reg = {
    id:    generateId(),
    name:  name  !== undefined ? name  : 'R' + index,
    value: value !== undefined ? toUint8(value) : 0,
  };
  registers.push(reg);
  renderRegisters();
  updateSelectOptions();
}

/**
 * Elimina el registro con el id dado.
 * @param {string} id — id del registro a eliminar
 */
function deleteRegister(id) {
  registers = registers.filter(r => r.id !== id);
  renderRegisters();
  updateSelectOptions();
  updateInputPreviews();
}

/**
 * Actualiza el nombre de un registro.
 * @param {string} id    — id del registro
 * @param {string} name  — nuevo nombre
 */
function setRegisterName(id, name) {
  const reg = registers.find(r => r.id === id);
  if (reg) {
    reg.name = name || reg.name;
    updateSelectOptions();
  }
}

/**
 * Actualiza el valor de un registro; clampea a 0-255.
 * @param {string} id    — id del registro
 * @param {number} value — nuevo valor
 */
function setRegisterValue(id, value) {
  const reg = registers.find(r => r.id === id);
  if (reg) {
    reg.value = toUint8(clampToInt(value));
    renderRegisterBinary(id);
    updateInputPreviews();
  }
}

/* ============================================================
   5. RENDERIZADO DE REGISTROS
   ============================================================ */

/**
 * Renderiza la lista completa de registros en el DOM.
 * Sólo se ejecuta en simulador.html (si el contenedor existe).
 */
function renderRegisters() {
  const container = document.getElementById('registerList');
  if (!container) return;

  container.innerHTML = '';
  registers.forEach(reg => {
    const item = buildRegisterElement(reg);
    container.appendChild(item);
  });
}

/**
 * Construye el elemento DOM de un registro.
 * @param {Object} reg — { id, name, value }
 * @returns {HTMLElement}
 */
function buildRegisterElement(reg) {
  const wrap = document.createElement('div');
  wrap.classList.add('reg-item');
  wrap.dataset.id = reg.id;

  const topRow = document.createElement('div');
  topRow.classList.add('reg-item-top');

  // Input nombre
  const nameInput = document.createElement('input');
  nameInput.type = 'text';
  nameInput.classList.add('reg-name-input');
  nameInput.value = reg.name;
  nameInput.placeholder = 'Nombre';
  nameInput.addEventListener('input', () => {
    setRegisterName(reg.id, nameInput.value);
  });

  // Input valor
  const valInput = document.createElement('input');
  valInput.type = 'number';
  valInput.classList.add('reg-val-input');
  valInput.value = reg.value;
  valInput.min = 0;
  valInput.max = MAX_UINT;
  valInput.placeholder = '0';
  valInput.addEventListener('input', () => {
    const raw = clampToInt(valInput.value);
    const clamped = toUint8(raw);
    // corregir el valor visual si está fuera de rango
    if (raw !== clamped) valInput.value = clamped;
    setRegisterValue(reg.id, clamped);
  });

  // Botón eliminar
  const delBtn = document.createElement('button');
  delBtn.classList.add('reg-delete-btn');
  delBtn.innerHTML = '✕';
  delBtn.title = 'Eliminar registro';
  delBtn.addEventListener('click', () => {
    deleteRegister(reg.id);
  });

  topRow.appendChild(nameInput);
  topRow.appendChild(valInput);
  topRow.appendChild(delBtn);

  // Representación binaria
  const binRow = document.createElement('div');
  binRow.classList.add('reg-binary-display');
  binRow.id = 'bin_' + reg.id;

  const bits = toBin8(reg.value);
  for (let i = 0; i < BITS; i++) {
    const bitEl = document.createElement('span');
    bitEl.classList.add('reg-bit');
    if (bits[i] === '1') bitEl.classList.add('active');
    bitEl.textContent = bits[i];
    binRow.appendChild(bitEl);
  }

  wrap.appendChild(topRow);
  wrap.appendChild(binRow);
  return wrap;
}

/**
 * Actualiza sólo la fila de bits de un registro sin re-renderizar todo.
 * @param {string} id
 */
function renderRegisterBinary(id) {
  const reg = registers.find(r => r.id === id);
  if (!reg) return;
  const binRow = document.getElementById('bin_' + id);
  if (!binRow) return;

  const bits = toBin8(reg.value);
  const cells = binRow.querySelectorAll('.reg-bit');
  cells.forEach((cell, i) => {
    cell.textContent = bits[i];
    cell.classList.toggle('active', bits[i] === '1');
  });
}

/* ============================================================
   6. RENDERIZADO DE SELECTORES
   ============================================================ */

/**
 * Actualiza las opciones de los selects de entrada A y B.
 * Mantiene la selección actual si aún existe.
 */
function updateSelectOptions() {
  const selA = document.getElementById('selectA');
  const selB = document.getElementById('selectB');
  if (!selA || !selB) return;

  const prevA = selA.value;
  const prevB = selB.value;

  selA.innerHTML = '<option value="">— Selecciona registro —</option>';
  selB.innerHTML = '<option value="">— Selecciona registro —</option>';

  registers.forEach(reg => {
    const optA = document.createElement('option');
    optA.value = reg.id;
    optA.textContent = reg.name + '  (' + reg.value + ')';
    selA.appendChild(optA);

    const optB = document.createElement('option');
    optB.value = reg.id;
    optB.textContent = reg.name + '  (' + reg.value + ')';
    selB.appendChild(optB);
  });

  // restaurar selecciones previas si siguen existiendo
  if (registers.find(r => r.id === prevA)) selA.value = prevA;
  if (registers.find(r => r.id === prevB)) selB.value = prevB;

  updateInputPreviews();
}

/**
 * Actualiza los paneles de previsualización debajo de los selects.
 */
function updateInputPreviews() {
  const selA = document.getElementById('selectA');
  const selB = document.getElementById('selectB');
  const previewBinA = document.getElementById('previewBinA');
  const previewDecA = document.getElementById('previewDecA');
  const previewBinB = document.getElementById('previewBinB');
  const previewDecB = document.getElementById('previewDecB');
  const flowValA = document.getElementById('flowValA');
  const flowBinA = document.getElementById('flowBinA');
  const flowValB = document.getElementById('flowValB');
  const flowBinB = document.getElementById('flowBinB');
  if (!selA) return;

  const regA = registers.find(r => r.id === selA.value);
  const regB = registers.find(r => r.id === selB.value);

  if (previewBinA) previewBinA.textContent = regA ? toBin8(regA.value) : '--------';
  if (previewDecA) previewDecA.textContent = regA ? regA.value : '—';
  if (previewBinB) previewBinB.textContent = regB ? toBin8(regB.value) : '--------';
  if (previewDecB) previewDecB.textContent = regB ? regB.value : '—';

  if (flowValA) flowValA.textContent = regA ? regA.value  : '??';
  if (flowBinA) flowBinA.textContent = regA ? toBin8(regA.value) : '--------';
  if (flowValB) flowValB.textContent = regB ? regB.value  : '??';
  if (flowBinB) flowBinB.textContent = regB ? toBin8(regB.value) : '--------';
}

/* ============================================================
   7. OPERACIONES ALU
   ============================================================ */

/**
 * Objeto con la implementación de cada operación ALU.
 * Cada función recibe (a, b) como Uint8 y devuelve { raw, flags, explain }.
 * raw: resultado SIN máscara (para calcular flags de carry/overflow).
 */
const ALU_OPS = {

  ADD(a, b) {
    const raw = a + b;
    const result = toUint8(raw);
    const carry    = raw > MAX_UINT;
    const overflow = toInt8(a) + toInt8(b) < MIN_INT ||
                     toInt8(a) + toInt8(b) > MAX_INT;
    return {
      result,
      flags: buildFlags(result, carry, overflow),
      explain: buildExplain('ADD', a, b, result, raw, carry, overflow),
    };
  },

  SUB(a, b) {
    const raw = a - b;
    const result = toUint8(raw);
    const borrow   = raw < 0;
    const overflow = toInt8(a) - toInt8(b) < MIN_INT ||
                     toInt8(a) - toInt8(b) > MAX_INT;
    return {
      result,
      flags: buildFlags(result, borrow, overflow),
      explain: buildExplain('SUB', a, b, result, raw, borrow, overflow),
    };
  },

  MUL(a, b) {
    const raw = a * b;
    const result = toUint8(raw);
    const carry   = raw > MAX_UINT;
    const overflow = toInt8(a) * toInt8(b) < MIN_INT ||
                     toInt8(a) * toInt8(b) > MAX_INT;
    return {
      result,
      flags: buildFlags(result, carry, overflow),
      explain: buildExplain('MUL', a, b, result, raw, carry, overflow),
    };
  },

  AND(a, b) {
    const result = toUint8(a & b);
    return {
      result,
      flags: buildFlags(result, false, false),
      explain: buildExplain('AND', a, b, result, result, false, false),
    };
  },

  OR(a, b) {
    const result = toUint8(a | b);
    return {
      result,
      flags: buildFlags(result, false, false),
      explain: buildExplain('OR', a, b, result, result, false, false),
    };
  },

  XOR(a, b) {
    const result = toUint8(a ^ b);
    return {
      result,
      flags: buildFlags(result, false, false),
      explain: buildExplain('XOR', a, b, result, result, false, false),
    };
  },

  NOT(a, _b) {
    const result = toUint8(~a);
    return {
      result,
      flags: buildFlags(result, false, false),
      explain: `NOT <span class="exp-highlight">${a}</span> = <span class="exp-highlight">${result}</span>. ` +
               `Todos los bits se invierten: ${toBin8(a)} → ${toBin8(result)}.`,
    };
  },

  SHL(a, b) {
    // b se limita a 0-7
    const shift  = toUint8(b) & 0x07;
    const raw    = a << shift;
    const result = toUint8(raw);
    const carry  = (a << shift) > MAX_UINT;
    return {
      result,
      flags: buildFlags(result, carry, false),
      explain: `SHL: <span class="exp-highlight">${a}</span> desplazado <span class="exp-highlight">${shift}</span> posición(es) a la izquierda. ` +
               `Equivale a ${a} × 2<sup>${shift}</sup> = ${a * Math.pow(2, shift)} (sin signo). ` +
               `Resultado 8 bits: <span class="exp-highlight">${result}</span>.` +
               (carry ? ' <strong>Carry activo</strong>: se perdieron bits.' : ''),
    };
  },

  SHR(a, b) {
    const shift  = toUint8(b) & 0x07;
    const result = toUint8(a >>> shift);
    return {
      result,
      flags: buildFlags(result, false, false),
      explain: `SHR: <span class="exp-highlight">${a}</span> desplazado <span class="exp-highlight">${shift}</span> posición(es) a la derecha. ` +
               `Equivale a ⌊${a} ÷ 2<sup>${shift}</sup>⌋ = ${Math.floor(a / Math.pow(2, shift))}. ` +
               `Resultado 8 bits: <span class="exp-highlight">${result}</span>.`,
    };
  },

  CMP(a, b) {
    // CMP no almacena resultado; usa la resta para establecer banderas
    const raw    = a - b;
    const result = toUint8(raw);
    const borrow   = raw < 0;
    const overflow = toInt8(a) - toInt8(b) < MIN_INT ||
                     toInt8(a) - toInt8(b) > MAX_INT;
    const flags  = buildFlags(result, borrow, overflow);

    let relation;
    if (a === b)       relation = `<strong>A = B</strong> (iguales). Bandera Z activa.`;
    else if (a > b)    relation = `<strong>A > B</strong> (${a} mayor que ${b}).`;
    else               relation = `<strong>A < B</strong> (${a} menor que ${b}).`;

    return {
      result,     // el resultado interno se muestra pero no se "guarda"
      flags,
      explain: `CMP compara <span class="exp-highlight">${a}</span> con <span class="exp-highlight">${b}</span> mediante sustracción interna. ` +
               `${relation} Diferencia = ${raw}.`,
    };
  },
};

/* ============================================================
   8. BANDERAS
   ============================================================ */

/**
 * Calcula las 4 banderas de estado para un resultado dado.
 * @param {number} result  — resultado en 8 bits
 * @param {boolean} carry  — carry o borrow externo
 * @param {boolean} overflow — overflow con signo
 * @returns {{ Z, C, N, V }}
 */
function buildFlags(result, carry, overflow) {
  return {
    Z: result === 0,
    C: !!carry,
    N: !!(result & SIGN),
    V: !!overflow,
  };
}

/**
 * Genera una explicación textual para operaciones aritméticas y lógicas básicas.
 */
function buildExplain(op, a, b, result, raw, carry, overflow) {
  const opSymbols = { ADD: '+', SUB: '−', MUL: '×', AND: 'AND', OR: 'OR', XOR: 'XOR' };
  const sym = opSymbols[op] || op;

  let text = `<span class="exp-highlight">${a}</span> ${sym} <span class="exp-highlight">${b}</span> = `;
  text    += `<span class="exp-highlight">${raw}</span>`;

  if (raw !== result) {
    text += ` → truncado a 8 bits: <span class="exp-highlight">${result}</span> (${toBin8(result)})`;
  } else {
    text += ` (${toBin8(result)})`;
  }

  const flagNotes = [];
  if (result === 0)  flagNotes.push('<strong>Z=1</strong>: resultado cero');
  if (carry)         flagNotes.push('<strong>C=1</strong>: acarreo/préstamo de 8 bits');
  if (result & SIGN) flagNotes.push('<strong>N=1</strong>: bit de signo activo (negativo en com. 2)');
  if (overflow)      flagNotes.push('<strong>V=1</strong>: desbordamiento de rango con signo [−128, 127]');

  if (flagNotes.length) {
    text += '. ' + flagNotes.join(', ') + '.';
  } else {
    text += '. Sin banderas especiales.';
  }

  return text;
}

/* ============================================================
   9. EJECUCIÓN DE LA ALU
   ============================================================ */

/**
 * Lee los selects, ejecuta la operación y actualiza toda la interfaz.
 */
function executeALU() {
  const selA = document.getElementById('selectA');
  const selB = document.getElementById('selectB');
  if (!selA || !selB) return;

  const regA = registers.find(r => r.id === selA.value);
  const regB = registers.find(r => r.id === selB.value);

  // Para NOT sólo se necesita A
  if (!regA) {
    showExplanation('⚠️ Selecciona al menos el registro de <strong>Entrada A</strong> para ejecutar.');
    return;
  }
  if (!regB && currentOp !== 'NOT') {
    showExplanation('⚠️ Selecciona el registro de <strong>Entrada B</strong> para esta operación.');
    return;
  }

  const a = regA.value;
  const b = regB ? regB.value : 0;

  const opFn = ALU_OPS[currentOp];
  if (!opFn) {
    showExplanation('⚠️ Operación no reconocida.');
    return;
  }

  const { result, flags, explain } = opFn(a, b);

  updateResultDisplay(result);
  updateFlags(flags);
  showExplanation(explain);
  updateFlowVisual(a, b, result, currentOp);
  animateBits(result);
}

/* ============================================================
   10. ACTUALIZACIÓN DE LA INTERFAZ DE RESULTADOS
   ============================================================ */

/**
 * Muestra el resultado en decimal, con signo y hexadecimal.
 * @param {number} result — Uint8
 */
function updateResultDisplay(result) {
  const elDec    = document.getElementById('resultDec');
  const elSigned = document.getElementById('resultSigned');
  const elHex    = document.getElementById('resultHex');

  if (elDec)    elDec.textContent    = result;
  if (elSigned) elSigned.textContent = toInt8(result);
  if (elHex)    elHex.textContent    = toHex8(result);

  // Actualiza la fila de bits individuales
  renderResultBits(result);
}

/**
 * Actualiza los 8 bit-cells del resultado.
 * @param {number} result — Uint8
 */
function renderResultBits(result) {
  const display = document.getElementById('bitsDisplay');
  if (!display) return;

  const bin = toBin8(result);
  const cells = display.querySelectorAll('.bit-cell');
  cells.forEach((cell, i) => {
    cell.textContent = bin[i];
    cell.classList.toggle('active', bin[i] === '1');
  });
}

/**
 * Actualiza el panel de banderas en la UI.
 * @param {{ Z, C, N, V }} flags
 */
function updateFlags(flags) {
  const map = {
    flagZ: flags.Z,
    flagC: flags.C,
    flagN: flags.N,
    flagV: flags.V,
  };

  Object.entries(map).forEach(([id, active]) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.toggle('flag-active', active);
    const indicator = el.querySelector('.flag-indicator');
    if (indicator) indicator.textContent = active ? '1' : '0';
  });
}

/**
 * Muestra el texto de explicación.
 * @param {string} html
 */
function showExplanation(html) {
  const el = document.getElementById('explanationText');
  if (el) el.innerHTML = html;
}

/* ============================================================
   11. FLUJO VISUAL
   ============================================================ */

/**
 * Actualiza el diagrama de flujo con los valores actuales.
 * @param {number} a      — valor entrada A
 * @param {number} b      — valor entrada B
 * @param {number} result — resultado
 * @param {string} op     — nombre de la operación
 */
function updateFlowVisual(a, b, result, op) {
  const flowOp   = document.getElementById('flowOp');
  const flowResult = document.getElementById('flowResult');
  const flowResultBin = document.getElementById('flowResultBin');
  const flowAlu  = document.getElementById('flowAlu');
  const flowOutput = document.getElementById('flowOutput');

  if (flowOp)        flowOp.textContent       = op;
  if (flowResult)    flowResult.textContent   = result;
  if (flowResultBin) flowResultBin.textContent = toBin8(result);

  // Animación de activación
  [document.getElementById('flowNodeA'),
   document.getElementById('flowNodeB'),
   flowAlu, flowOutput].forEach(el => {
    if (!el) return;
    el.classList.remove('active');
    // forzar reflow para re-disparar la transición
    void el.offsetWidth;
    el.classList.add('active');
  });
}

/* ============================================================
   12. ANIMACIÓN DE BITS
   ============================================================ */

/**
 * Aplica una animación de flash secuencial a los bits del resultado.
 * @param {number} result — Uint8
 */
function animateBits(result) {
  const display = document.getElementById('bitsDisplay');
  if (!display) return;

  const cells = display.querySelectorAll('.bit-cell');
  const bin   = toBin8(result);

  cells.forEach((cell, i) => {
    setTimeout(() => {
      cell.classList.add('flash');
      setTimeout(() => {
        cell.classList.remove('flash');
        cell.classList.toggle('active', bin[i] === '1');
      }, 150);
    }, i * 40);
  });
}

/* ============================================================
   13. CARGA DE EJEMPLOS RÁPIDOS
   ============================================================ */

/**
 * Carga un ejemplo predefinido: ajusta dos registros de ejemplo
 * con los valores dados y ejecuta la operación.
 * @param {number} valA
 * @param {number} valB
 * @param {string} op
 */
function loadExample(valA, valB, op) {
  // Asegurar que existen al menos 2 registros
  while (registers.length < 2) {
    addRegister('R' + registers.length, 0);
  }

  // Asignar valores a los dos primeros registros
  registers[0].value = toUint8(valA);
  registers[1].value = toUint8(valB);

  renderRegisters();
  updateSelectOptions();

  // Seleccionar los dos primeros registros
  const selA = document.getElementById('selectA');
  const selB = document.getElementById('selectB');
  if (selA) selA.value = registers[0].id;
  if (selB) selB.value = registers[1].id;

  // Seleccionar la operación
  setOperation(op);
  updateInputPreviews();
  executeALU();
}

/* ============================================================
   14. OPERACIÓN ACTUAL (selector de botones)
   ============================================================ */

/**
 * Establece la operación ALU activa y actualiza los botones visuales.
 * @param {string} op — 'ADD', 'SUB', etc.
 */
function setOperation(op) {
  currentOp = op;

  const buttons = document.querySelectorAll('.op-btn');
  buttons.forEach(btn => {
    btn.classList.toggle('active', btn.dataset.op === op);
  });

  // Actualizar el indicador del flujo visual
  const flowOp = document.getElementById('flowOp');
  if (flowOp) flowOp.textContent = op;
}

/* ============================================================
   15. VALORES ALEATORIOS
   ============================================================ */

/**
 * Asigna valores aleatorios a todos los registros existentes.
 */
function randomizeRegisters() {
  registers.forEach(reg => {
    reg.value = randInt(0, MAX_UINT);
  });
  renderRegisters();
  updateSelectOptions();
  updateInputPreviews();
}

/* ============================================================
   16. REINICIAR TODO
   ============================================================ */

/**
 * Restaura el simulador a su estado inicial con 2 registros.
 */
function resetSimulator() {
  registers = [];
  currentOp = 'ADD';

  addRegister('R0', 0);
  addRegister('R1', 0);

  setOperation('ADD');
  updateInputPreviews();

  // Limpiar resultados
  updateResultDisplay(0);
  updateFlags({ Z: false, C: false, N: false, V: false });
  showExplanation('Selecciona registros y una operación, luego presiona <strong>Ejecutar</strong> para ver el resultado detallado.');
  updateFlowVisual(0, 0, 0, 'ADD');
}

/* ============================================================
   17. NAVEGACIÓN — menú hamburguesa (todas las páginas)
   ============================================================ */

function initNavToggle() {
  const toggle = document.getElementById('navToggle');
  const links  = document.getElementById('navLinks');
  if (!toggle || !links) return;

  toggle.addEventListener('click', () => {
    links.classList.toggle('open');
  });

  // Cerrar al hacer clic en un enlace
  links.querySelectorAll('a').forEach(a => {
    a.addEventListener('click', () => links.classList.remove('open'));
  });
}

/* ============================================================
   18. INICIALIZACIÓN DE EVENTOS (sólo en simulador.html)
   ============================================================ */

function initSimulator() {
  // Inicializar con 2 registros por defecto
  addRegister('R0', 15);
  addRegister('R1', 10);

  // Seleccionar los dos primeros automáticamente
  setTimeout(() => {
    const selA = document.getElementById('selectA');
    const selB = document.getElementById('selectB');
    if (selA && registers[0]) selA.value = registers[0].id;
    if (selB && registers[1]) selB.value = registers[1].id;
    updateInputPreviews();
  }, 0);

  // Botón añadir registro
  const btnAdd = document.getElementById('btnAddRegister');
  if (btnAdd) {
    btnAdd.addEventListener('click', () => {
      addRegister('R' + registers.length, 0);
    });
  }

  // Botón ejecutar
  const btnExec = document.getElementById('btnExecute');
  if (btnExec) {
    btnExec.addEventListener('click', executeALU);
  }

  // Botón aleatorio
  const btnRandom = document.getElementById('btnRandom');
  if (btnRandom) {
    btnRandom.addEventListener('click', () => {
      randomizeRegisters();
      executeALU();
    });
  }

  // Botón reiniciar
  const btnReset = document.getElementById('btnReset');
  if (btnReset) {
    btnReset.addEventListener('click', resetSimulator);
  }

  // Selectores A y B
  const selA = document.getElementById('selectA');
  const selB = document.getElementById('selectB');
  if (selA) selA.addEventListener('change', updateInputPreviews);
  if (selB) selB.addEventListener('change', updateInputPreviews);

  // Botones de operación
  const opContainer = document.getElementById('opButtons');
  if (opContainer) {
    opContainer.addEventListener('click', (e) => {
      const btn = e.target.closest('.op-btn');
      if (btn && btn.dataset.op) {
        setOperation(btn.dataset.op);
      }
    });
  }

  // Botones de ejemplos rápidos
  const exampleBtns = document.querySelectorAll('.example-btn');
  exampleBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      loadExample(
        parseInt(btn.dataset.a, 10),
        parseInt(btn.dataset.b, 10),
        btn.dataset.op
      );
    });
  });
}

/* ============================================================
   19. PUNTO DE ENTRADA
   ============================================================ */

document.addEventListener('DOMContentLoaded', () => {
  // Inicializar navegación en todas las páginas
  initNavToggle();

  // Inicializar simulador sólo si estamos en simulador.html
  const simMain = document.querySelector('.sim-main');
  if (simMain) {
    initSimulator();
  }
});
