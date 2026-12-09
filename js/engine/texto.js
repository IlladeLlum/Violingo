// Pequeñas utilidades de texto en castellano.

// ['a', 'b', 'c'] → «a, b y c»
export function listaY(elementos) {
  const xs = elementos.map(String);
  if (xs.length <= 1) return xs.join('');
  return `${xs.slice(0, -1).join(', ')} y ${xs[xs.length - 1]}`;
}

const NUMEROS = ['cero', 'una', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez'];

// 2 → «dos»; a partir de 11, la cifra.
export function numeroTexto(n, { mayuscula = false } = {}) {
  const t = NUMEROS[n] ?? String(n);
  return mayuscula ? t[0].toUpperCase() + t.slice(1) : t;
}

export function plural(n, singular, pluralTexto = `${singular}s`) {
  return n === 1 ? singular : pluralTexto;
}

// 7.25 → «7,3»; null → «—»
export function decimal(valor, decimales = 1) {
  if (valor == null || Number.isNaN(valor)) return '—';
  return valor.toFixed(decimales).replace('.', ',');
}
