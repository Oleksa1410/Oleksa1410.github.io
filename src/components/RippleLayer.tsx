import { useEffect } from 'react'

const RIPPLE_TARGETS = [
  '.btn',
  '.icon-btn',
  '.mobile-nav-link',
  '.mobile-more-link',
  '.recent-row',
  '.currency-toggle button',
  '.equivalent-toggle button',
  '.type-toggle button',
  '.segmented button',
  '.auth-tabs button',
  '.month-switcher button',
  '.toast-close',
].join(', ')

/**
 * Global Material-style state ripple. It delegates from one pointerdown
 * listener so new buttons and links get the effect without extra wrappers.
 * Topbar controls are intentionally left untouched.
 */
export function RippleLayer() {
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return
    }

    const onPointerDown = (event: PointerEvent) => {
      if (event.pointerType === 'mouse' && event.button !== 0) return
      const source = event.target
      if (!(source instanceof Element)) return
      const target = source.closest(RIPPLE_TARGETS)
      if (!(target instanceof HTMLElement)) return
      if (target.closest('.topbar, .mobile-topbar')) return
      if (target.matches(':disabled, [aria-disabled="true"]')) return

      const rect = target.getBoundingClientRect()
      const size = Math.max(rect.width, rect.height) * 2.2
      const ripple = document.createElement('span')
      ripple.className = 'ripple'
      ripple.style.width = `${size}px`
      ripple.style.height = `${size}px`
      ripple.style.left = `${event.clientX - rect.left - size / 2}px`
      ripple.style.top = `${event.clientY - rect.top - size / 2}px`
      target.appendChild(ripple)
      ripple.addEventListener('animationend', () => ripple.remove(), {
        once: true,
      })
    }

    document.addEventListener('pointerdown', onPointerDown)
    return () => document.removeEventListener('pointerdown', onPointerDown)
  }, [])

  return null
}
