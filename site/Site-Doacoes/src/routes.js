import Inicio from "./paginas/inicial";
import Sobre from "./paginas/Sobre";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import Login from "./paginas/Login";
import CadastroInstitucional from "./paginas/CadastroInstitucional";
import CadastroPessoal from "./paginas/CadastroPessoal";
import Instituicoes from "./paginas/Instituicoes";
import Feed from "./paginas/Feed";
import Perfil from "./paginas/Perfil";
import EditarPerfil from "./paginas/EditarPerfil";
import FazerPedidos from "./paginas/FazerPedidos";
import Chat from "./paginas/Chat";
import RecuperarSenha from "./paginas/RecuperarSenha";
import RedefinirSenha from "./paginas/RedefinirSenha";
import { SessaoProvider, RotaProtegida } from "./utilitarios/sessao";

function AppRoutes(){
    return (
        <BrowserRouter>
        <SessaoProvider>
        <Routes>
        <Route path = "/"  element = {<Inicio />}></Route>
        <Route path = "/sobre"  element = {<Sobre />}></Route>
        <Route path = "/login"  element = {<Login />}></Route>
        <Route path = "/recuperar-senha"  element = {<RecuperarSenha />}></Route>
        <Route path = "/redefinir-senha/:token"  element = {<RedefinirSenha />}></Route>
        <Route path = "/cadastro-institucional"  element = {<CadastroInstitucional />}></Route>
        <Route path = "/cadastro-pessoal"  element = {<CadastroPessoal />}></Route>
        <Route path = "/instituicoes"  element = {<Instituicoes />}></Route>
        <Route path = "/feed"  element = {<RotaProtegida><Feed /></RotaProtegida>}></Route>
        <Route path="/instituicao/:id" element={<Perfil />} />
        <Route path="/editar-perfil" element={<RotaProtegida><EditarPerfil /></RotaProtegida>} />
        <Route path="/fazer-pedidos" element={<RotaProtegida><FazerPedidos /></RotaProtegida>} />
        <Route path="/chat" element={<RotaProtegida><Chat /></RotaProtegida>} />
        </Routes>
        </SessaoProvider>
        </BrowserRouter>
    );
}

export default AppRoutes;