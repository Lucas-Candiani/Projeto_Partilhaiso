
export const soDigitos = (v) =>
    String(v ?? '').replace(/\D/g, '');

// ---------- MÁSCARAS ----------

function aplicar(digitos, formato) {
    let i = 0;
    let saida = '';

    for (const c of formato) {
        if (i >= digitos.length) break;

        if (c === '#') {
            saida += digitos[i++];
        } else {
            saida += c;
        }
    }

    return saida;
}

export const mascaraCPF = (v) =>
    aplicar(soDigitos(v).slice(0, 11), '###.###.###-##');

export const mascaraCNPJ = (v) =>
    aplicar(soDigitos(v).slice(0, 14), '##.###.###/####-##');

export function mascaraTelefone(v) {
    const d = soDigitos(v).slice(0, 11);

    return aplicar(
        d,
        d.length > 10 ? '(##) #####-####' : '(##) ####-####'
    );
}

// ---------- FORMATAÇÃO ----------

export const formatarCPF = mascaraCPF;
export const formatarCNPJ = mascaraCNPJ;
export const formatarTelefone = mascaraTelefone;

export const formatarDocumento = (doc, tipo) =>
    tipo === 'CNPJ' ? mascaraCNPJ(doc) : mascaraCPF(doc);

// ---------- VALIDAÇÃO CPF ----------

export function cpfValido(valor) {
    const cpf = soDigitos(valor);

    if (cpf.length !== 11) return false;

    // Rejeita sequências repetidas
    if (/^(\d)\1{10}$/.test(cpf)) return false;

    // Primeiro dígito verificador
    let soma = 0;

    for (let i = 0; i < 9; i++) {
        soma += Number(cpf[i]) * (10 - i);
    }

    let resto = (soma * 10) % 11;
    let primeiroDigito = resto === 10 ? 0 : resto;

    if (primeiroDigito !== Number(cpf[9])) {
        return false;
    }

    // Segundo dígito verificador
    soma = 0;

    for (let i = 0; i < 10; i++) {
        soma += Number(cpf[i]) * (11 - i);
    }

    resto = (soma * 10) % 11;

    let segundoDigito = resto === 10 ? 0 : resto;

    return segundoDigito === Number(cpf[10]);
}

// ---------- VALIDAÇÃO CNPJ ----------

export function cnpjValido(valor) {
    const cnpj = soDigitos(valor);

    if (cnpj.length !== 14) return false;

    if (/^(\d)\1{13}$/.test(cnpj)) return false;

    function calcularDigito(base) {
        const pesos = base.length === 12
            ? [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]
            : [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];

        const soma = base.reduce(
            (total, numero, i) => total + Number(numero) * pesos[i],
            0
        );

        const resto = soma % 11;

        return resto < 2 ? 0 : 11 - resto;
    }

    const numeros = cnpj.split('');

    const primeiro = calcularDigito(numeros.slice(0, 12));

    if (primeiro !== Number(cnpj[12])) return false;

    const segundo = calcularDigito(numeros.slice(0, 13));

    return segundo === Number(cnpj[13]);
}

// ---------- VALIDAÇÃO TELEFONE ----------

export function telefoneValido(valor) {
    const d = soDigitos(valor);

    if (d.length !== 10 && d.length !== 11) return false;

    const ddd = Number(d.slice(0, 2));

    if (ddd < 11 || ddd > 99) return false;

    if (d.length === 11) {
        return d[2] === '9';
    }

    return /[2-5]/.test(d[2]);
}

// ---------- CHAVE PIX ----------

const UUID =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function tipoDaChavePix(chave) {
    const c = String(chave ?? '').trim();

    if (c.includes('@')) return 'email';
    if (c.startsWith('+')) return 'telefone';

    if (/^[0-9a-f]{8}-[0-9a-f]{4}-/i.test(c)) {
        return 'aleatoria';
    }

    return soDigitos(c).length > 11 ? 'cnpj' : 'cpf';
}

export function mascaraChavePix(tipo, valor) {
    if (tipo === 'cpf') return mascaraCPF(valor);
    if (tipo === 'cnpj') return mascaraCNPJ(valor);
    if (tipo === 'telefone') return mascaraTelefone(valor);

    if (tipo === 'email') {
        return String(valor).replace(/\s/g, '').toLowerCase();
    }

    return String(valor)
        .toLowerCase()
        .replace(/[^0-9a-f-]/g, '')
        .slice(0, 36);
}

export function formatarChavePix(chave) {
    const c = String(chave ?? '').trim();

    if (!c) return '';

    const tipo = tipoDaChavePix(c);

    if (tipo === 'telefone') {
        return mascaraTelefone(c.replace(/^\+55/, ''));
    }

    if (tipo === 'cpf' || tipo === 'cnpj') {
        return mascaraChavePix(tipo, c);
    }

    return c;
}

export function chavePixParaSalvar(tipo, texto) {
    const t = String(texto ?? '').trim();

    if (!t) return '';

    if (tipo === 'telefone') return '+55' + soDigitos(t);

    if (tipo === 'cpf' || tipo === 'cnpj') {
        return soDigitos(t);
    }

    return t;
}

export function validarChavePix(tipo, texto) {
    const t = String(texto ?? '').trim();

    if (!t) return '';

    if (tipo === 'cpf' && !cpfValido(t)) {
        return 'Chave Pix: CPF inválido.';
    }

    if (tipo === 'cnpj' && !cnpjValido(t)) {
        return 'Chave Pix: CNPJ inválido.';
    }

    if (tipo === 'telefone' && !telefoneValido(t)) {
        return 'Chave Pix: telefone inválido.';
    }

    if (tipo === 'email' && !EMAIL.test(t)) {
        return 'Chave Pix: email inválido.';
    }

    if (tipo === 'aleatoria' && !UUID.test(t)) {
        return 'Chave Pix: chave aleatória inválida.';
    }

    return '';
}
