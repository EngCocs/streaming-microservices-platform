type Variant = 'genre' | 'category' | 'rating' | 'warning' | 'error' | 'type' | 'age'

export default function Badge({ label, variant = 'genre' }: { label: string; variant?: Variant }) {
  return <span className={`badge badge-${variant}`}>{label}</span>
}
