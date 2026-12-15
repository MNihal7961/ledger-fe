import type { FC } from 'react'
import AppWordmark from './AppWordmark.tsx'
import './FullPageLoader.scss'

const FullPageLoader: FC = () => (
  <div className="full-page-loader" role="status" aria-label="Loading">
    <AppWordmark size={48} className="full-page-loader-brand" />

    <div className="full-page-loader-track" aria-hidden="true">
      <div className="full-page-loader-bar" />
    </div>
  </div>
)

export default FullPageLoader
