import { useEffect, useState } from 'react'

/** Battement par défaut de l'horloge : la ligne rouge avance sans coût. */
const DEFAULT_INTERVAL = 30_000

/**
 * Instant courant, rafraîchi à intervalle régulier.
 *
 * L'indicateur d'heure courante n'a pas besoin de la seconde près : un
 * battement toutes les 30 secondes suffit à voir la ligne descendre, sans
 * re-rendre la grille à chaque seconde. Le premier rendu part de l'horloge
 * réelle, ce qui garde le composant utilisable hors navigateur.
 */
export function useNow(intervalMs: number = DEFAULT_INTERVAL): Date {
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), intervalMs)

    return () => clearInterval(id)
  }, [intervalMs])

  return now
}
