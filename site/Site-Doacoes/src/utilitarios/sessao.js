import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { api } from './api';

// Guarda "quem está logado" e deixa todas as páginas lerem isso sem
// precisar perguntar ao servidor de novo.
const SessaoContext = createContext(null);

const SEM_LOGIN = { logado: false, seguindo: [] };

export function SessaoProvider({ children }){
    const [usuario, setUsuario] = useState(SEM_LOGIN);
    const [carregando, setCarregando] = useState(true);

    // Pergunta ao servidor quem está logado (usado ao abrir o site e depois de seguir etc.)
    const recarregar = useCallback(async () => {
        try {
            const dados = await api('/auth/me');
            setUsuario({ seguindo: [], ...dados });
            return dados;
        } catch {
            setUsuario(SEM_LOGIN);
            return SEM_LOGIN;
        } finally {
            setCarregando(false);
        }
    }, []);

    useEffect(() => {
        recarregar();
    }, [recarregar]);

    // Usado pelo login e pelos cadastros, que já recebem o usuário do servidor
    const entrar = useCallback((dados) => {
        setUsuario({ seguindo: [], ...dados });
        setCarregando(false);
    }, []);

    const sair = useCallback(async () => {
        try {
            await api('/auth/logout', { metodo: 'POST' });
        } catch {
            // mesmo com falha de rede, limpa a tela
        }
        setUsuario(SEM_LOGIN);
    }, []);

    return (
        <SessaoContext.Provider value={{ usuario, carregando, recarregar, entrar, sair }}>
            {children}
        </SessaoContext.Provider>
    );
}

export function useSessao(){
    return useContext(SessaoContext);
}

// Envolve as páginas que exigem login. Quem não entrou vai para /login
// e, depois de entrar, volta para a página que queria abrir.
export function RotaProtegida({ children }){
    const { usuario, carregando } = useSessao();
    const local = useLocation();

    if (carregando) return <p style={{ padding: 24 }}>Carregando...</p>;

    if (!usuario.logado){
        return (
            <Navigate
                to="/login"
                replace
                state={{ de: local.pathname + local.search + local.hash }}
            />
        );
    }

    return children;
}
