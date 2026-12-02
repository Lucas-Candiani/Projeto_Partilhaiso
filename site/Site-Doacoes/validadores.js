const soDigitos = (v) => String(v ?? '').replace(/\D/g, '');

function cpfValido(v) {
  const d = soDigitos(v);
  if (d.length !== 11 || /^(\d)\1+$/.test(d)) return false;
  for (const t of [9, 10]) {
    let soma = 0;
    for (let i = 0; i < t; i++) soma += Number(d[i]) * (t + 1 - i);
    if (((soma * 10) % 11) % 10 !== Number(d[t])) return false;
  }
  return true;
}

function cnpjValido(v) {
  const d = soDigitos(v);
  if (d.length !== 14 || /^(\d)\1+$/.test(d)) return false;
  const calc = (t) => {
    const pesos = t === 12
      ? [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]
      : [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
    const r = pesos.reduce((s, p, i) => s + Number(d[i]) * p, 0) % 11;
    return r < 2 ? 0 : 11 - r;
  };
  return calc(12) === Number(d[12]) && calc(13) === Number(d[13]);
}

function telefoneValido(v) {
  const d = soDigitos(v);
  if (d.length < 10 || d.length > 11) return false;
  if (Number(d.slice(0, 2)) < 11) return false;
  if (d.length === 11) return d[2] === '9';
  return /[2-5]/.test(d[2]);
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Devolve a chave no formato que o Pix exige, ou lança Error com a mensagem
function normalizarPix(valor) {
  const v = String(valor ?? '').trim();
  if (!v) return null;

  if (v.includes('@')) {
    if (!EMAIL.test(v)) throw new Error('Chave Pix: email inválido.');
    return v.toLowerCase();
  }
  if (UUID.test(v)) return v.toLowerCase();

  if (v.startsWith('+')) {
    const d = soDigitos(v);
    if (d.startsWith('55') && telefoneValido(d.slice(2))) return '+' + d;
    throw new Error('Chave Pix: telefone inválido.');
  }

  const d = soDigitos(v);
  if (d.length === 14 && cnpjValido(d)) return d;
  if (d.length === 11 && cpfValido(d)) return d;
  throw new Error('Chave Pix inválida. Use CPF, CNPJ, telefone, email ou chave aleatória.');
}

module.exports = { soDigitos, cpfValido, cnpjValido, telefoneValido, normalizarPix };