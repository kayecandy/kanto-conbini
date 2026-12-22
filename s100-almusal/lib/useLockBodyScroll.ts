'use client';

import { useEffect } from 'react';

let lastTouchStart: { x: number; y: number } | null = null;

function getLockCount(): number {
  if (typeof document === 'undefined') return 0;
  return Number(document.documentElement.dataset.scrollLocks || '0') || 0;
}

function setLockCount(count: number) {
  if (typeof document === 'undefined') return;
  if (count <= 0) {
    delete document.documentElement.dataset.scrollLocks;
  } else {
    document.documentElement.dataset.scrollLocks = String(count);
  }
}

function hasScrollableAncestor(
  el: HTMLElement | null,
  boundary: Element
): boolean {
  let node: HTMLElement | null = el;
  while (node && node !== boundary && node !== document.body) {
    const style = window.getComputedStyle(node);
    const overflowY = style.overflowY;
    if (
      (overflowY === 'auto' || overflowY === 'scroll') &&
      node.scrollHeight > node.clientHeight + 1
    ) {
      return true;
    }
    node = node.parentElement;
  }
  return false;
}

function handleTouchStart(e: TouchEvent) {
  if (e.touches.length === 1) {
    lastTouchStart = {
      x: e.touches[0].clientX,
      y: e.touches[0].clientY,
    };
  }
}

function handleTouchMove(e: TouchEvent) {
  if (e.touches.length > 1) return;
  const target = e.target as HTMLElement | null;
  const dialog = target?.closest('[role="dialog"]');

  // Touching outside any dialog (e.g. dark backdrop) -> block background scroll
  if (!dialog) {
    e.preventDefault();
    return;
  }

  // Inside a scrollable region of the dialog -> allow native scrolling
  if (hasScrollableAncestor(target, dialog)) {
    return;
  }

  // On non-scrollable areas of the dialog (e.g. sticky footer/header):
  // allow horizontal swipes, block vertical drag that would rubber-band the background page
  if (lastTouchStart && e.touches.length === 1) {
    const dx = Math.abs(e.touches[0].clientX - lastTouchStart.x);
    const dy = Math.abs(e.touches[0].clientY - lastTouchStart.y);
    if (dx > dy) return;
  }

  e.preventDefault();
}

function lockBody() {
  if (typeof window === 'undefined') return;
  const prev = getLockCount();
  if (prev === 0) {
    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';
    document.body.style.overscrollBehavior = 'none';
    document.addEventListener('touchstart', handleTouchStart, { passive: true });
    document.addEventListener('touchmove', handleTouchMove, { passive: false });
  }
  setLockCount(prev + 1);
}

function unlockBody() {
  if (typeof window === 'undefined') return;
  const next = Math.max(0, getLockCount() - 1);
  setLockCount(next);
  if (next === 0) {
    document.documentElement.style.overflow = '';
    document.body.style.overflow = '';
    document.body.style.overscrollBehavior = '';
    document.removeEventListener('touchstart', handleTouchStart);
    document.removeEventListener('touchmove', handleTouchMove);
    lastTouchStart = null;
  }
}

export function useLockBodyScroll(locked: boolean) {
  useEffect(() => {
    if (!locked) return;
    lockBody();
    return () => {
      unlockBody();
    };
  }, [locked]);
}
