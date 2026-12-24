import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './styles.css';

const root = document.getElementById('root');
if (!root) throw new Error('Elemento #root não encontrado.');

// N-076: o esqueleto do documento sai assim que o React assume a tela.
document.getElementById('app-boot')?.remove();
// Z-021: o servidor entrega `#server-content` dentro de `#root` para leitores sem
// JavaScript. `createRoot` acrescenta em vez de substituir, então o bloco sai antes
// da montagem — senão o texto apareceria duas vezes para quem executa JS.
root.querySelector('#server-content')?.remove();
createRoot(root).render(<StrictMode><App /></StrictMode>);
