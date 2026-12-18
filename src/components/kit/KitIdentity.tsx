/**
 * Z-178 · Identidade do kit: nome, cor e ícone
 *
 * A sugestão vem do agente `kit` no modo `identity`, mas quem manda é a pessoa:
 * tudo é editável, inclusive o que o modelo sugeriu. Cor vira token de tema
 * (data-cor), nunca hex, e o ícone é um nome do lucide na lista fechada.
 */

import { Award, BookOpen, Briefcase, Coffee, Gift, Heart, Home, Leaf, Rocket, Smile, Sparkles, Star, Sun, Users, Zap, type LucideIcon } from 'lucide-react';
import { useState } from 'react';
import {
  KIT_IDENTITY_COLORS,
  KIT_IDENTITY_ICONS,
  KIT_IDENTITY_NAME_LIMIT,
  type KitIdentityColor,
  type KitIdentityIcon,
} from '../../../shared/kitAi';

const ICON_MAP: Record<KitIdentityIcon, LucideIcon> = {
  Gift, Package: Gift, Heart, Star, Sparkles, Coffee, Briefcase, Award,
  Leaf, Sun, Home, Users, Rocket, BookOpen, Smile, Zap,
};

export interface KitIdentityValue {
  nome: string;
  cor: KitIdentityColor | null;
  icone: KitIdentityIcon | null;
}

interface KitIdentityProps {
  value: KitIdentityValue;
  onChange: (next: KitIdentityValue) => void;
  /** Nome usado no campo de texto da composição; a sugestão parte dele. */
  nomeComposicao: string;
}

export default function KitIdentity({ value, onChange, nomeComposicao }: KitIdentityProps) {
  const [loading, setLoading] = useState(false);
  const [mensagem, setMensagem] = useState('');
  const IconeAtual = value.icone ? ICON_MAP[value.icone] : Gift;

  async function sugerir() {
    const nome = (value.nome || nomeComposicao).trim();
    if (nome.length < 2 || loading) return;
    setLoading(true);
    setMensagem('');
    try {
      const response = await fetch('/api/kit-ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: 'identity', nome }),
      });
      if (!response.ok) {
        setMensagem('A sugestão de identidade não respondeu; siga com a sua.');
        return;
      }
      const body = await response.json() as { nome: string | null; cor: KitIdentityColor | null; icone: KitIdentityIcon | null; source: string };
      if (body.source !== 'model') {
        setMensagem('Não deu para sugerir desta vez; escolha cor e ícone do seu jeito.');
        return;
      }
      onChange({ nome: body.nome ?? value.nome, cor: body.cor ?? value.cor, icone: body.icone ?? value.icone });
      setMensagem('Sugestão aplicada. Troque o que não combinar.');
    } catch {
      setMensagem('Sem conexão com a sugestão; escolha você mesmo.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="kit-identity">
      <span className="kit-identity__titulo"><IconeAtual aria-hidden="true" size={16} /> Identidade do kit</span>
      <div className="kit-identity__campos">
        <label>Nome do kit
          <input
            value={value.nome}
            maxLength={KIT_IDENTITY_NAME_LIMIT}
            placeholder="Ex.: Boas-vindas 2027"
            onChange={(event) => onChange({ ...value, nome: event.target.value })}
          />
        </label>
        <button type="button" className="button" onClick={() => void sugerir()} disabled={loading || (!value.nome && !nomeComposicao)}>
          <Sparkles aria-hidden="true" size={14} /> {loading ? 'Pensando…' : 'Sugerir identidade'}
        </button>
      </div>
      <fieldset className="kit-identity__cores">
        <legend>Cor</legend>
        {KIT_IDENTITY_COLORS.map((cor) => (
          <button
            key={cor}
            type="button"
            data-cor={cor}
            className={value.cor === cor ? 'is-active' : ''}
            aria-pressed={value.cor === cor}
            aria-label={`Cor ${cor}`}
            title={cor}
            onClick={() => onChange({ ...value, cor: value.cor === cor ? null : cor })}
          />
        ))}
      </fieldset>
      <fieldset className="kit-identity__icones">
        <legend>Ícone</legend>
        {KIT_IDENTITY_ICONS.map((nome) => {
          const Icone = ICON_MAP[nome];
          return (
            <button
              key={nome}
              type="button"
              className={value.icone === nome ? 'is-active' : ''}
              aria-pressed={value.icone === nome}
              aria-label={`Ícone ${nome}`}
              title={nome}
              onClick={() => onChange({ ...value, icone: value.icone === nome ? null : nome })}
            >
              <Icone aria-hidden="true" size={16} />
            </button>
          );
        })}
      </fieldset>
      {mensagem ? <p className="kit-identity__mensagem" role="status">{mensagem}</p> : null}
    </div>
  );
}
