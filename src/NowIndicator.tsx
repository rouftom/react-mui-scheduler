import { Box } from '@mui/material'

export interface NowIndicatorProps {
  /** Position (0 - 1) de l'instant courant dans la ligne horaire. */
  offset: number
}

/**
 * Ligne rouge de l'heure courante.
 *
 * Posée dans la cellule du jour affiché, elle marque l'instant présent comme
 * Google Agenda : un trait sur toute la largeur de la colonne et une pastille
 * à son départ. Le composant reste décoratif : il ne capte aucun clic et
 * laisse les tâches de la cellule interactives.
 */
export default function NowIndicator ({ offset }: NowIndicatorProps) {
  return (
    <Box
      aria-hidden="true"
      data-now-indicator=""
      // La position vient des données (l'heure courante), pas du thème.
      style={{ top: `${offset * 100}%` }}
      sx={{
        position: 'absolute',
        left: 0,
        right: 0,
        height: 0,
        borderTop: '2px solid',
        borderColor: 'error.main',
        pointerEvents: 'none',
        zIndex: 1
      }}
    >
      <Box
        component="span"
        sx={{
          position: 'absolute',
          left: 0,
          top: 0,
          width: 8,
          height: 8,
          borderRadius: '50%',
          bgcolor: 'error.main',
          transform: 'translate(-50%, -50%)'
        }}
      />
    </Box>
  )
}
