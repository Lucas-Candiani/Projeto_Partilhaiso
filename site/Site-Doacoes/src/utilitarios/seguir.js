import { api } from './api';

// Liga ou desliga o "seguir" e devolve a lista atualizada de ids seguidos
export async function alternarSeguir(instituicaoId){
    const resposta = await api(`/seguir/${instituicaoId}`, { metodo: 'POST' });
    return resposta.seguindo;
}
