/**
 * Z-071: o unico estado de som que atravessa videos. Cada video nasce mudo e
 * guarda o proprio botao; a sessao apenas lembra que o visitante ja pediu som
 * uma vez, para a proxima reproduzir com som num toque so. Nada toca sozinho e
 * nada liga som em outro item. Sai junto com "apagar meus dados locais".
 */
let optedIn = false;

export function hasSoundOptIn(): boolean {
  return optedIn;
}

export function markSoundOptIn(): void {
  optedIn = true;
}

export function forgetSoundOptIn(): void {
  optedIn = false;
}
