import { useState } from 'react'
import type { Profile } from '../../types'

type SizeKey = 'sm' | 'md' | 'lg' | 'xl'
const SIZES: Record<SizeKey, number> = { sm: 28, md: 40, lg: 56, xl: 80 }

interface ProfileAvatarProps {
  profile: Profile
  size?: SizeKey | number
  borderRadius?: string
}

export default function ProfileAvatar({ profile, size = 'md', borderRadius = 'var(--radius-md)' }: ProfileAvatarProps) {
  const px = typeof size === 'number' ? size : SIZES[size]
  const [imgError, setImgError] = useState(false)
  const letter = profile.name.charAt(0).toUpperCase()

  return (
    <div
      className="profile-avatar"
      style={{ width: px, height: px, borderRadius, fontSize: px * 0.4, flexShrink: 0 }}
    >
      {profile.avatarUrl && !imgError ? (
        <img src={profile.avatarUrl} alt={profile.name} onError={() => setImgError(true)} />
      ) : (
        letter
      )}
    </div>
  )
}
