import type { FC } from 'react'
import './AppLogo.scss'

interface AppLogoProps {
  size?: number
  inverse?: boolean
}

const AppLogo: FC<AppLogoProps> = ({ size = 32, inverse = false }) => (
  <svg
    className={inverse ? 'app-logo app-logo-inverse' : 'app-logo'}
    width={size}
    height={size}
    viewBox="0 0 64 64"
    role="img"
    aria-label="Ledger"
  >
    <rect className="app-logo-bg" width="64" height="64" rx="14" />
    <path className="app-logo-letter" d="M22 15h8v26h14v8H22z" />
  </svg>
)

export default AppLogo
