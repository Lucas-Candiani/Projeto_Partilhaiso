import { useState } from "react";
import { Link } from "react-router-dom";
import logo from './logo.png';
import styles from './Cabecalho.module.css';
import CabecalhoLink from "../CabecalhoLink";
import { useSessao } from "../../utilitarios/sessao";

function Cabecalho({ mostrarLogin = true }) {
    const { usuario } = useSessao();
    const [menuAberto, setMenuAberto] = useState(false);

    const fecharMenu = () => setMenuAberto(false);

    return (
        <header className={styles.cabecalho}>
            <Link to="/" onClick={fecharMenu}>
                <img src={logo} alt="Logo Partilhaiso" />
            </Link>

            <button
                type="button"
                className={styles.botaoMenu}
                onClick={() => setMenuAberto(!menuAberto)}
                aria-label="Abrir ou fechar menu"
                aria-expanded={menuAberto}
            >
                {menuAberto ? "✕" : "☰"}
            </button>

            <nav className={`${styles.menu} ${menuAberto ? styles.menuAberto : ""}`}>
                <div onClick={fecharMenu}>
                    <CabecalhoLink url="/instituicoes">Instituições</CabecalhoLink>
                </div>
                <div onClick={fecharMenu}>
                    <CabecalhoLink url="/sobre">Quem somos</CabecalhoLink>
                </div>
                {mostrarLogin && (
                    usuario.logado
                        ? <Link to="/feed" className={styles.botaoLogin} onClick={fecharMenu}>Meu feed</Link>
                        : <Link to="/login" className={styles.botaoLogin} onClick={fecharMenu}>Log in</Link>
                )}
            </nav>
        </header>
    );
}

export default Cabecalho;