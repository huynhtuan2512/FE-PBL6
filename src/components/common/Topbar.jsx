import { ChefHat, List, SquaresFour } from '@phosphor-icons/react'
import { Button } from 'antd'
import { NavLink, useLocation } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'

const pageLabels = {
  '/dashboard': 'Tổng quan',
  '/staff': 'Không gian phục vụ',
  '/admin': 'Quản trị hệ thống',
}

export default function Topbar({ onMenu, mobileNav, menuButtonRef }) {
  const { pathname } = useLocation()
  const { role } = useAuth()
  const roleLabel = role === 'ADMIN' ? 'Quản trị viên' : 'Nhân viên'

  return (
    <header className="topbar">
      <div className="topbar-leading">
        <Button
          ref={menuButtonRef}
          className="icon-button menu-button"
          type="text"
          icon={<List size={20} />}
          onClick={onMenu}
          aria-label="Mở menu"
          aria-controls="primary-navigation"
          aria-expanded={mobileNav}
        />
        <div className="topbar-context" aria-label="Vị trí hiện tại">
          <span>ROBO/OPS</span>
          <span aria-hidden="true">/</span>
          <strong>{pageLabels[pathname] ?? 'Không gian vận hành'}</strong>
        </div>
      </div>
      <div className="topbar-actions">
        <span className="topbar-role" aria-label={`Vai trò: ${roleLabel}`}>{roleLabel}</span>
        <nav className="topbar-shortcuts" aria-label="Điều hướng nhanh">
          <NavLink
            to="/staff"
            className={({ isActive }) => `topbar-shortcut ${isActive ? 'active' : ''}`}
            aria-label="Không gian phục vụ"
          >
            <ChefHat size={16} aria-hidden="true" />
            <span className="topbar-shortcut-full">Không gian phục vụ</span>
            <span className="topbar-shortcut-compact" aria-hidden="true">Phục vụ</span>
          </NavLink>
          <NavLink
            to="/dashboard"
            className={({ isActive }) => `topbar-shortcut ${isActive ? 'active' : ''}`}
            aria-label="Tổng quan"
          >
            <SquaresFour size={16} aria-hidden="true" />
            <span>Tổng quan</span>
          </NavLink>
        </nav>
      </div>
    </header>
  )
}
