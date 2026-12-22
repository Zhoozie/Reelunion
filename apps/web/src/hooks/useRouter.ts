import { useEffect, useState } from 'react';

export type Route =
  | { name: 'home' }
  | { name: 'about' }
  | { name: 'privacy' }
  | { name: 'faq' }
  | { name: 'create-room' }
  | { name: 'join-room' }
  | { name: 'room'; roomCode: string };

/** 解析当前路径对应的页面，未匹配的路径回退到首页 */
export function resolveRoute(pathname: string): Route {
  if (pathname === '/about') return { name: 'about' };
  if (pathname === '/privacy') return { name: 'privacy' };
  if (pathname === '/faq') return { name: 'faq' };
  if (pathname === '/room/create') return { name: 'create-room' };
  if (pathname === '/room/join') return { name: 'join-room' };

  const roomMatch = /^\/room\/([a-zA-Z0-9]{5})\/?$/.exec(pathname);
  if (roomMatch) return { name: 'room', roomCode: roomMatch[1].toUpperCase() };

  return { name: 'home' };
}

/** 客户端跳转：更新地址栏并通知路由监听者，不触发整页刷新 */
export function navigate(path: string): void {
  if (window.location.pathname === path) return;
  window.history.pushState(null, '', path);
  window.dispatchEvent(new PopStateEvent('popstate'));
  window.scrollTo({ top: 0 });
}

export function useRoute(): Route {
  const [pathname, setPathname] = useState(() => window.location.pathname);

  useEffect(() => {
    const handlePopState = () => setPathname(window.location.pathname);
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  return resolveRoute(pathname);
}
