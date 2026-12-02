import Cabecalho from "../../componentes/Cabecalho";
import Rodape from "../../componentes/Rodape";
import styles from "./Inicio.module.css";
import { Link, Navigate } from "react-router-dom";
import { useSessao } from "../../utilitarios/sessao";

function Inicio() {
  const { usuario, carregando } = useSessao();
  if (carregando) return null;
  if (usuario.logado) return <Navigate to="/feed" replace />;

  return (
    <div className={styles.pagina}>
      <Cabecalho />
      <main className={styles.principal}>
        <div className={styles.conteudo}>
          <h1 className={styles.titulo}>
            Ajude-nos a levar o <span className={styles.destaque}>paraíso</span> para quem mais precisa.
          </h1>
          <Link to="/instituicoes" className={styles.botao}>
            Quero ajudar uma instituição!
          </Link>
        </div>

        <picture className={styles.picture}>
            <source
                media="(max-width: 850px)"
                srcSet="/imagempartilhaiso-mobile.jpeg"
            />
            <img
                src="/imagempartilhaiso.jpeg"
                alt="Ilustração Partilhaíso"
                className={styles.foto}
            />
        </picture>
      </main>
      <Rodape />
    </div>
  );
}

export default Inicio;