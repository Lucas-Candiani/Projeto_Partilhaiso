// Endereço da API. Para trocar, crie um arquivo .env na raiz com:
// REACT_APP_API_URL=http://192.168.0.10:3001   (ex.: para testar pelo celular)
export const API = process.env.REACT_APP_API_URL || 'http://localhost:3001';

// Chama a API já enviando o cookie de login (credentials: 'include').
// - "corpo" vira JSON automaticamente
// - se o servidor responder com erro, lança um Error com a mensagem dele
//   (erro.status guarda o código: 401 = precisa entrar, 403 = sem permissão...)
export async function api(caminho, { metodo = 'GET', corpo } = {}){
    let resposta;

    try {
        resposta = await fetch(`${API}${caminho}`, {
            method: metodo,
            credentials: 'include',
            headers: corpo !== undefined ? { 'Content-Type': 'application/json' } : {},
            body: corpo !== undefined ? JSON.stringify(corpo) : undefined
        });
    } catch {
        const erro = new Error('Não foi possível conectar ao servidor.');
        erro.status = 0;
        throw erro;
    }

    let dados = null;
    try {
        dados = await resposta.json();
    } catch {
        // não veio JSON
    }

    // A API sempre responde JSON. Se não veio, o endereço não é o da API
    // (por exemplo, outro programa está usando a porta).
    if (dados === null){
        const erro = new Error('Resposta inesperada. Confira se a API está rodando na porta certa.');
        erro.status = resposta.status || 0;
        throw erro;
    }

    if (!resposta.ok){
        const erro = new Error(dados?.erro || 'Ocorreu um erro. Tente novamente.');
        erro.status = resposta.status;
        throw erro;
    }

    return dados;
}
