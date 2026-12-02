import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';
import iconeUrl from './assets/icone_uaifrila.png';

// FAVICON DA ABA — a imagem FICA em src/assets, sem copia em public/.
// O Vite gera a URL com hash no build, por isso nao da para escrever o
// caminho fixo no index.html (ele daria 404, como aconteceu com
// /icone_uaifrila.png). Aqui o link e criado por JS com a URL importada,
// que o Vite resolve certo no build e no dev.
const linkExistente = document.querySelector<HTMLLinkElement>("link[rel~='icon']");
const link = linkExistente || document.createElement('link');
link.rel = 'icon';
link.type = 'image/png';
link.href = iconeUrl;
if (!linkExistente) document.head.appendChild(link);

ReactDOM.createRoot(document.getElementById('root')!).render(<React.StrictMode><App /></React.StrictMode>);
