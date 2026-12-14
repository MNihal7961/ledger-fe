import { Card, Table, Tag, Typography, type TableColumnsType } from 'antd'
import type { FC } from 'react'
import { useAuth } from '../../context/auth/useAuth.ts'
import type { RoleAssignment } from '../../interface/auth.ts'
import './HomePage.scss'

const columns: TableColumnsType<RoleAssignment> = [
  {
    title: 'Applies to',
    key: 'scope',
    render: (_, row) => (row.scope === 'global' ? 'All branches' : `Branch ${row.branchId}`),
  },
  {
    title: 'Role',
    key: 'role',
    render: (_, row) => <Tag color="processing">{row.role.name}</Tag>,
  },
  {
    title: 'Permissions',
    key: 'permissions',
    render: (_, row) => (
      <div className="home-page-permissions">
        {row.permissions.map((key) => (
          <Tag key={key}>{key}</Tag>
        ))}
      </div>
    ),
  },
]

/** Placeholder start page: shows who is logged in and what they can do. */
const HomePage: FC = () => {
  const { user, roles } = useAuth()

  return (
    <div className="home-page">
      <Typography.Title level={3} className="home-page-title">
        Welcome, {user?.name}
      </Typography.Title>
      <Typography.Paragraph type="secondary" className="home-page-subtitle">
        {user?.email}
      </Typography.Paragraph>

      <Card title="Your access">
        <Table<RoleAssignment>
          rowKey={(row) => `${row.scope}-${row.branchId ?? 'global'}`}
          columns={columns}
          dataSource={roles}
          pagination={false}
          scroll={{ x: 'max-content' }}
          locale={{ emptyText: 'No roles assigned yet' }}
        />
      </Card>
    </div>
  )
}

export default HomePage
