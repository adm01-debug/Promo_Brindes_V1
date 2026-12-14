import { useId } from 'react';

interface LogoConsentFieldProps {
  checked: boolean;
  onChange(next: boolean): void;
  marca?: string | null;
}

/**
 * Z-194: consentimento explícito para o logo da conta aparecer na capa da
 * revista pública. Nasce desmarcado de propósito: sem um clique consciente o
 * logo não viaja, e o texto diz onde ele fica e como tirá-lo depois.
 */
export default function LogoConsentField({ checked, onChange, marca }: LogoConsentFieldProps) {
  const id = useId();
  return (
    <div className="logo-consent">
      <label className="logo-consent__choice" htmlFor={id}>
        <input
          id={id}
          type="checkbox"
          checked={checked}
          onChange={(event) => onChange(event.target.checked)}
        />
        <span>
          {marca ? `Coloco o logo de ${marca}` : 'Coloco o logo da minha conta'} na capa desta revista e declaro
          que tenho direito de usar esta marca.
        </span>
      </label>
      <p className="logo-consent__hint">
        O logo aparece só na capa da revista que este link abre e fica guardado no link, não na sua conta.
        Para tirá-lo depois, apague o logo no estúdio de marca ou revogue o link: a revista antiga deixa de
        mostrar o logotipo na hora.
      </p>
    </div>
  );
}