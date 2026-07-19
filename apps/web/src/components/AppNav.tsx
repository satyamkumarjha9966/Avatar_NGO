import { useState } from 'react';
import { Link as RouterLink, useLocation } from 'react-router-dom';
import {
  AppBar,
  Box,
  Button,
  Collapse,
  Container,
  Divider,
  Drawer,
  IconButton,
  List,
  ListItemButton,
  ListItemText,
  Menu,
  MenuItem,
  Toolbar,
  Typography,
} from '@mui/material';
import MenuIcon from '@mui/icons-material/Menu';
import LanguageIcon from '@mui/icons-material/Language';
import ExpandLess from '@mui/icons-material/ExpandLess';
import ExpandMore from '@mui/icons-material/ExpandMore';
import AccountCircleIcon from '@mui/icons-material/AccountCircle';
import type { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';
import { useAuth } from '@/features/auth/AuthContext';
import { NotificationBell } from '@/features/notifications/NotificationBell';
import { appConfig } from '@/config/app';
import {
  ACCOUNT_NAV_ITEMS,
  PUBLIC_NAV_GROUPS,
  PUBLIC_TOP_LINKS,
  filterNavItems,
  getDefaultDashboardPath,
  getVisibleDashboardNav,
  type NavGroup,
  type NavItem,
} from '@/config/navigation';

function navLabel(item: NavItem, t: TFunction): string {
  return item.labelKey ? t(item.labelKey, { defaultValue: item.label }) : item.label;
}

function isPathActive(currentPath: string, itemPath: string): boolean {
  if (itemPath === '/') return currentPath === '/';
  return currentPath === itemPath || currentPath.startsWith(`${itemPath}/`);
}

function isGroupActive(currentPath: string, group: NavGroup): boolean {
  return group.items.some((item) => isPathActive(currentPath, item.path));
}

interface NavDropdownProps {
  group: NavGroup;
  currentPath: string;
}

function NavDropdown({ group, currentPath }: NavDropdownProps) {
  const { t } = useTranslation();
  const [anchor, setAnchor] = useState<null | HTMLElement>(null);
  const open = Boolean(anchor);
  const active = isGroupActive(currentPath, group);

  return (
    <>
      <Button
        color="inherit"
        size="small"
        onClick={(e) => setAnchor(e.currentTarget)}
        aria-haspopup="true"
        aria-expanded={open}
        sx={{ fontWeight: active ? 700 : 400, color: active ? 'primary.main' : 'inherit' }}
      >
        {group.labelKey ? t(group.labelKey, group.label) : group.label}
      </Button>
      <Menu anchorEl={anchor} open={open} onClose={() => setAnchor(null)}>
        {group.items.map((item) => (
          <MenuItem
            key={item.path}
            component={RouterLink}
            to={item.path}
            onClick={() => setAnchor(null)}
            selected={isPathActive(currentPath, item.path)}
          >
            {navLabel(item, t)}
          </MenuItem>
        ))}
      </Menu>
    </>
  );
}

export function AppNav() {
  const { t, i18n } = useTranslation();
  const location = useLocation();
  const { user, isAuthenticated, logout, hasPermission, hasAnyRole } = useAuth();
  const checker = { user, hasPermission, hasAnyRole };

  const [mobileOpen, setMobileOpen] = useState(false);
  const [langAnchor, setLangAnchor] = useState<null | HTMLElement>(null);
  const [accountAnchor, setAccountAnchor] = useState<null | HTMLElement>(null);
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({});

  const dashboardItems = getVisibleDashboardNav(checker);
  const accountItems = filterNavItems(ACCOUNT_NAV_ITEMS, checker);
  const defaultDashboard = getDefaultDashboardPath(checker);

  const changeLanguage = (lang: string) => {
    void i18n.changeLanguage(lang);
    setLangAnchor(null);
  };

  const toggleGroup = (label: string) => {
    setExpandedGroups((prev) => ({ ...prev, [label]: !prev[label] }));
  };

  const closeMobile = () => setMobileOpen(false);

  const mobileDrawer = (
    <Box sx={{ width: 300 }} role="navigation" aria-label="Mobile navigation">
      <Box sx={{ p: 2 }}>
        <Typography variant="h6" fontWeight={700} color="primary.main">{appConfig.name}</Typography>
        {isAuthenticated && user && (
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>{user.name}</Typography>
        )}
      </Box>
      <Divider />
      <List dense>
        {PUBLIC_TOP_LINKS.map((item) => (
          <ListItemButton key={item.path} component={RouterLink} to={item.path} onClick={closeMobile} selected={isPathActive(location.pathname, item.path)}>
            <ListItemText primary={navLabel(item, t)} />
          </ListItemButton>
        ))}
        {PUBLIC_NAV_GROUPS.map((group) => (
          <Box key={group.label}>
            <ListItemButton onClick={() => toggleGroup(group.label)}>
              <ListItemText primary={group.labelKey ? t(group.labelKey, group.label) : group.label} />
              {expandedGroups[group.label] ? <ExpandLess /> : <ExpandMore />}
            </ListItemButton>
            <Collapse in={expandedGroups[group.label]} unmountOnExit>
              <List component="div" disablePadding dense>
                {group.items.map((item) => (
                  <ListItemButton
                    key={item.path}
                    sx={{ pl: 4 }}
                    component={RouterLink}
                    to={item.path}
                    onClick={closeMobile}
                    selected={isPathActive(location.pathname, item.path)}
                  >
                    <ListItemText primary={navLabel(item, t)} />
                  </ListItemButton>
                ))}
              </List>
            </Collapse>
          </Box>
        ))}
        {isAuthenticated && (
          <>
            <Divider sx={{ my: 1 }} />
            <ListItemButton disabled sx={{ opacity: 1 }}>
              <ListItemText primary={t('nav.account', 'My Account')} primaryTypographyProps={{ fontWeight: 700, variant: 'subtitle2' }} />
            </ListItemButton>
            {dashboardItems.map((item) => (
              <ListItemButton key={item.path} component={RouterLink} to={item.path} onClick={closeMobile} selected={isPathActive(location.pathname, item.path)}>
                <ListItemText primary={navLabel(item, t)} />
              </ListItemButton>
            ))}
            {accountItems.map((item) => (
              <ListItemButton key={item.path} component={RouterLink} to={item.path} onClick={closeMobile} selected={isPathActive(location.pathname, item.path)}>
                <ListItemText primary={navLabel(item, t)} />
              </ListItemButton>
            ))}
            <ListItemButton onClick={() => { closeMobile(); void logout(); }}>
              <ListItemText primary={t('nav.logout', 'Logout')} />
            </ListItemButton>
          </>
        )}
        {!isAuthenticated && (
          <ListItemButton component={RouterLink} to="/login" onClick={closeMobile}>
            <ListItemText primary={t('nav.login')} />
          </ListItemButton>
        )}
      </List>
    </Box>
  );

  return (
    <AppBar position="sticky" color="default" elevation={0} sx={{ bgcolor: 'background.paper', borderBottom: 1, borderColor: 'divider' }}>
      <Container maxWidth="lg">
        <Toolbar disableGutters sx={{ gap: 1, minHeight: { xs: 56, sm: 64 } }}>
          <Typography
            component={RouterLink}
            to="/"
            variant="h6"
            sx={{ flexGrow: { xs: 1, md: 0 }, fontWeight: 700, color: 'primary.main', textDecoration: 'none', mr: { md: 2 }, whiteSpace: 'nowrap' }}
          >
            {appConfig.name}
          </Typography>

          <Box component="nav" aria-label="Main navigation" sx={{ display: { xs: 'none', lg: 'flex' }, alignItems: 'center', gap: 0.25, flexGrow: 1, flexWrap: 'wrap' }}>
            {PUBLIC_TOP_LINKS.map((item) => (
              <Button
                key={item.path}
                component={RouterLink}
                to={item.path}
                color="inherit"
                size="small"
                sx={{ fontWeight: isPathActive(location.pathname, item.path) ? 700 : 400, color: isPathActive(location.pathname, item.path) ? 'primary.main' : 'inherit' }}
              >
                {navLabel(item, t)}
              </Button>
            ))}
            {PUBLIC_NAV_GROUPS.map((group) => (
              <NavDropdown key={group.label} group={group} currentPath={location.pathname} />
            ))}
          </Box>

          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, ml: 'auto' }}>
            <Button
              component={RouterLink}
              to="/donate"
              variant="contained"
              color="secondary"
              size="small"
              sx={{ display: { xs: 'none', sm: 'inline-flex' } }}
            >
              {t('nav.donate')}
            </Button>

            {isAuthenticated && <NotificationBell />}

            <IconButton aria-label={t('nav.language', 'Change language')} onClick={(e) => setLangAnchor(e.currentTarget)} size="small">
              <LanguageIcon />
            </IconButton>
            <Menu anchorEl={langAnchor} open={Boolean(langAnchor)} onClose={() => setLangAnchor(null)}>
              {appConfig.supportedLanguages.map((lang) => (
                <MenuItem key={lang} onClick={() => changeLanguage(lang)} selected={i18n.language === lang}>
                  {lang === 'en' ? 'English' : 'हिन्दी'}
                </MenuItem>
              ))}
            </Menu>

            {isAuthenticated ? (
              <>
                <Button
                  color="inherit"
                  size="small"
                  startIcon={<AccountCircleIcon />}
                  onClick={(e) => setAccountAnchor(e.currentTarget)}
                  aria-haspopup="true"
                  sx={{ display: { xs: 'none', md: 'inline-flex' }, maxWidth: 160 }}
                >
                  <Typography variant="body2" noWrap>{user?.name}</Typography>
                </Button>
                <Menu anchorEl={accountAnchor} open={Boolean(accountAnchor)} onClose={() => setAccountAnchor(null)}>
                  {dashboardItems.map((item) => (
                    <MenuItem key={item.path} component={RouterLink} to={item.path} onClick={() => setAccountAnchor(null)}>
                      {navLabel(item, t)}
                    </MenuItem>
                  ))}
                  {dashboardItems.length > 0 && <Divider />}
                  <MenuItem component={RouterLink} to={defaultDashboard} onClick={() => setAccountAnchor(null)}>
                    {t('nav.dashboard')}
                  </MenuItem>
                  <MenuItem component={RouterLink} to="/change-password" onClick={() => setAccountAnchor(null)}>
                    {t('nav.changePassword', 'Change Password')}
                  </MenuItem>
                  <MenuItem onClick={() => { setAccountAnchor(null); void logout(); }}>
                    {t('nav.logout', 'Logout')}
                  </MenuItem>
                </Menu>
              </>
            ) : (
              <Button component={RouterLink} to="/login" variant="outlined" size="small" sx={{ display: { xs: 'none', sm: 'inline-flex' } }}>
                {t('nav.login')}
              </Button>
            )}

            <IconButton sx={{ display: { lg: 'none' } }} aria-label={t('nav.openMenu', 'Open menu')} onClick={() => setMobileOpen(true)}>
              <MenuIcon />
            </IconButton>
          </Box>
        </Toolbar>
      </Container>

      <Drawer anchor="right" open={mobileOpen} onClose={closeMobile} ModalProps={{ keepMounted: true }}>
        {mobileDrawer}
      </Drawer>
    </AppBar>
  );
}
