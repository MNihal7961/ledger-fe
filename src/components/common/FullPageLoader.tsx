import { Typography } from 'antd'
import type { FC } from 'react'
import AppLogo from './AppLogo.tsx'
import './FullPageLoader.scss'

const FullPageLoader: FC = () => (
  <div className="full-page-loader" role="status" aria-label="Loading">
    <div className="full-page-loader-brand" aria-hidden="true">
      <AppLogo size={48} />
      <Typography.Text className="full-page-loader-name">edger</Typography.Text>
    </div>

    <div className="full-page-loader-track" aria-hidden="true">
      <div className="full-page-loader-bar" />
    </div>
  </div>
)

export default FullPageLoader
