export function formatDate(value: string | null | undefined): string {
  if (!value) return 'No disponible'

  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'No disponible'

  return date.toLocaleDateString('es-GT')
}
