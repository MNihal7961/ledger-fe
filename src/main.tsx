import { StyleProvider } from '@ant-design/cssinjs'
import { App as AntApp, ConfigProvider } from 'antd'
import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import { antdTheme } from './theme/tokens.ts'
import './index.css'

createRoot(document.getElementById('root')!).render(
    <StyleProvider layer>
      <ConfigProvider theme={antdTheme} modal={{ centered: true }}>
        <AntApp>
          <App />
        </AntApp>
      </ConfigProvider>
    </StyleProvider>
)
