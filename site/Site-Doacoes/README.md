# Partilhaíso

Site (React) + API (Express) + banco MySQL.

## Como rodar

1. **Banco:** crie as tabelas com `mysql -u root -p < schema.sql`.
2. **Configuração:** copie `.env.example` para `.env` e preencha usuário/senha do MySQL e o `SESSION_SECRET`.
3. **Dados de exemplo (opcional):** `npm run importar` (instituições, posts, comentários e doações do `db.json`).
4. **API:** `npm run server` (http://localhost:3001).
5. **Site:** em outro terminal, `npm start` (http://localhost:3000).

Para testar pelo celular, crie na raiz um `.env` com `REACT_APP_API_URL=http://IP-DO-PC:3001` e acrescente `http://IP-DO-PC:3000` em `CORS_ORIGIN`.

## O que a API faz

- **Login por sessão** (cookie `httpOnly` guardado no MySQL): `/auth/cadastro-pessoal`, `/auth/cadastro-institucional`, `/auth/login`, `/auth/logout`, `/auth/me`. Senhas com bcrypt.
- **Instituições:** leitura pública; só o dono edita o próprio perfil e os pedidos (`PATCH /instituicoes/:id`).
- **Posts e comentários:** só conta institucional posta (na própria instituição) e só o dono apaga; comentar exige login.
- **Seguir:** `POST /seguir/:id` alterna seguir/deixar de seguir.
- **Chat:** conversas entre contas (`/chat/conversas...`). Uma doação feita logado também envia a mensagem para o chat da instituição.

---

# Getting Started with Create React App

This project was bootstrapped with [Create React App](https://github.com/facebook/create-react-app).

## Available Scripts

In the project directory, you can run:

### `npm start`

Runs the app in the development mode.\
Open [http://localhost:3000](http://localhost:3000) to view it in your browser.

The page will reload when you make changes.\
You may also see any lint errors in the console.

### `npm test`

Launches the test runner in the interactive watch mode.\
See the section about [running tests](https://facebook.github.io/create-react-app/docs/running-tests) for more information.

### `npm run build`

Builds the app for production to the `build` folder.\
It correctly bundles React in production mode and optimizes the build for the best performance.

The build is minified and the filenames include the hashes.\
Your app is ready to be deployed!

See the section about [deployment](https://facebook.github.io/create-react-app/docs/deployment) for more information.

### `npm run eject`

**Note: this is a one-way operation. Once you `eject`, you can't go back!**

If you aren't satisfied with the build tool and configuration choices, you can `eject` at any time. This command will remove the single build dependency from your project.

Instead, it will copy all the configuration files and the transitive dependencies (webpack, Babel, ESLint, etc) right into your project so you have full control over them. All of the commands except `eject` will still work, but they will point to the copied scripts so you can tweak them. At this point you're on your own.

You don't have to ever use `eject`. The curated feature set is suitable for small and middle deployments, and you shouldn't feel obligated to use this feature. However we understand that this tool wouldn't be useful if you couldn't customize it when you are ready for it.

## Learn More

You can learn more in the [Create React App documentation](https://facebook.github.io/create-react-app/docs/getting-started).

To learn React, check out the [React documentation](https://reactjs.org/).

### Code Splitting

This section has moved here: [https://facebook.github.io/create-react-app/docs/code-splitting](https://facebook.github.io/create-react-app/docs/code-splitting)

### Analyzing the Bundle Size

This section has moved here: [https://facebook.github.io/create-react-app/docs/analyzing-the-bundle-size](https://facebook.github.io/create-react-app/docs/analyzing-the-bundle-size)

### Making a Progressive Web App

This section has moved here: [https://facebook.github.io/create-react-app/docs/making-a-progressive-web-app](https://facebook.github.io/create-react-app/docs/making-a-progressive-web-app)

### Advanced Configuration

This section has moved here: [https://facebook.github.io/create-react-app/docs/advanced-configuration](https://facebook.github.io/create-react-app/docs/advanced-configuration)

### Deployment

This section has moved here: [https://facebook.github.io/create-react-app/docs/deployment](https://facebook.github.io/create-react-app/docs/deployment)

### `npm run build` fails to minify

This section has moved here: [https://facebook.github.io/create-react-app/docs/troubleshooting#npm-run-build-fails-to-minify](https://facebook.github.io/create-react-app/docs/troubleshooting#npm-run-build-fails-to-minify)
