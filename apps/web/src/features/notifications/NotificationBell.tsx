import { useCallback, useEffect, useState } from 'react';
import {
  Badge,
  Box,
  Divider,
  IconButton,
  List,
  ListItem,
  ListItemText,
  Menu,
  MenuItem,
  Tooltip,
  Typography,
} from '@mui/material';
import NotificationsNoneIcon from '@mui/icons-material/NotificationsNone';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { Notification } from '@avataar/shared-types';
import {
  fetchNotifications,
  fetchUnreadCount,
  markAllNotificationsRead,
  markNotificationRead,
} from '@/services/notifications';
import { useNotificationSocket } from '@/hooks/useNotificationSocket';
import { useAuth } from '@/features/auth/AuthContext';

function formatTime(iso: string): string {
  return new Date(iso).toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function NotificationBell() {
  const { isAuthenticated } = useAuth();
  const queryClient = useQueryClient();
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const open = Boolean(anchorEl);

  const { data: unreadCount = 0, refetch: refetchCount } = useQuery({
    queryKey: ['notifications', 'unread-count'],
    queryFn: fetchUnreadCount,
    enabled: isAuthenticated,
    refetchInterval: 60_000,
  });

  const { data: notificationsData, refetch: refetchList } = useQuery({
    queryKey: ['notifications', 'list'],
    queryFn: () => fetchNotifications({ limit: 10 }),
    enabled: isAuthenticated && open,
  });

  const handleIncoming = useCallback(
    (_notification: Notification) => {
      void refetchCount();
      if (open) void refetchList();
    },
    [open, refetchCount, refetchList],
  );

  useNotificationSocket({
    enabled: isAuthenticated,
    onNotification: handleIncoming,
  });

  useEffect(() => {
    if (isAuthenticated) void refetchCount();
  }, [isAuthenticated, refetchCount]);

  const handleOpen = (event: React.MouseEvent<HTMLElement>) => {
    setAnchorEl(event.currentTarget);
  };

  const handleClose = () => {
    setAnchorEl(null);
  };

  const handleMarkRead = async (id: string) => {
    await markNotificationRead(id);
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['notifications'] }),
    ]);
  };

  const handleMarkAllRead = async () => {
    await markAllNotificationsRead();
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['notifications'] }),
    ]);
  };

  const items = notificationsData?.items ?? [];

  return (
    <>
      <Tooltip title="Notifications">
        <IconButton color="inherit" onClick={handleOpen} aria-label="notifications">
          <Badge badgeContent={unreadCount} color="error" max={99}>
            <NotificationsNoneIcon />
          </Badge>
        </IconButton>
      </Tooltip>
      <Menu
        anchorEl={anchorEl}
        open={open}
        onClose={handleClose}
        slotProps={{ paper: { sx: { width: 360, maxHeight: 420 } } }}
      >
        <Box sx={{ px: 2, py: 1.5, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Typography variant="subtitle1" fontWeight={600}>
            Notifications
          </Typography>
          {unreadCount > 0 && (
            <Typography
              variant="caption"
              sx={{ cursor: 'pointer', color: 'primary.main' }}
              onClick={() => void handleMarkAllRead()}
            >
              Mark all read
            </Typography>
          )}
        </Box>
        <Divider />
        {items.length === 0 ? (
          <MenuItem disabled>
            <ListItemText primary="No notifications yet" />
          </MenuItem>
        ) : (
          <List dense disablePadding sx={{ maxHeight: 320, overflow: 'auto' }}>
            {items.map((item) => (
              <ListItem
                key={item.id}
                divider
                sx={{
                  bgcolor: item.status === 'read' ? 'transparent' : 'action.hover',
                  cursor: item.status === 'read' ? 'default' : 'pointer',
                }}
                onClick={() => {
                  if (item.status !== 'read') void handleMarkRead(item.id);
                }}
              >
                <ListItemText
                  primary={item.title}
                  secondary={
                    <>
                      <Typography variant="body2" color="text.secondary" sx={{ display: 'block' }}>
                        {item.body}
                      </Typography>
                      <Typography variant="caption" color="text.disabled">
                        {formatTime(item.createdAt)}
                      </Typography>
                    </>
                  }
                  primaryTypographyProps={{ fontWeight: item.status === 'read' ? 400 : 600 }}
                />
              </ListItem>
            ))}
          </List>
        )}
      </Menu>
    </>
  );
}
