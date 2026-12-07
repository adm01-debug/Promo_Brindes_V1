import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './styles.css';

const root = document.getElementById('root');
if (!root) throw new Error('Elemento #root não encontrado.');

// N-076: o esqueleto do documento sai assim que o React assume a tela.
document.getElementById('app-boot')?.remove();
createRoot(root).render(<StrictMode><App /></StrictMode>);
