import {
  cloneElement,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from 'react'
import type {
  FocusEvent as ReactFocusEvent,
  PointerEvent as ReactPointerEvent,
  ReactElement,
  ReactNode,
} from 'react'
import { createPortal } from 'react-dom'

interface FloatingHintProps {
  content: ReactNode
  children: ReactElement<{ 'aria-describedby'?: string }>
  placement?: 'top' | 'bottom'
  className?: string
}

/**
 * A small glass tooltip rendered through a portal so it is never clipped by
 * cards with `overflow: hidden`. It opens on mouse hover, keyboard focus and
 * touch/tap; Escape and clicking outside dismiss it.
 */
export function FloatingHint({
  content,
  children,
  placement = 'bottom',
  className = '',
}: FloatingHintProps) {
  const tooltipId = useId()
  const anchorRef = useRef<HTMLSpanElement>(null)
  const bubbleRef = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(false)
  const [position, setPosition] = useState({ top: 0, left: 0, ready: false })

  const updatePosition = useCallback(() => {
    const anchor = anchorRef.current
    const bubble = bubbleRef.current
    if (!anchor || !bubble) return

    const anchorRect = anchor.getBoundingClientRect()
    const bubbleRect = bubble.getBoundingClientRect()
    const gap = 10
    const margin = 10

    let top =
      placement === 'top'
        ? anchorRect.top - bubbleRect.height - gap
        : anchorRect.bottom + gap
    if (top < margin) top = anchorRect.bottom + gap
    if (top + bubbleRect.height > window.innerHeight - margin) {
      top = Math.max(margin, anchorRect.top - bubbleRect.height - gap)
    }

    const centered =
      anchorRect.left + anchorRect.width / 2 - bubbleRect.width / 2
    const left = Math.min(
      Math.max(centered, margin),
      Math.max(margin, window.innerWidth - bubbleRect.width - margin),
    )

    setPosition({ top, left, ready: true })
  }, [placement])

  useLayoutEffect(() => {
    if (!open) return
    updatePosition()
    const handleViewportChange = () => updatePosition()
    window.addEventListener('resize', handleViewportChange)
    window.addEventListener('scroll', handleViewportChange, true)
    return () => {
      window.removeEventListener('resize', handleViewportChange)
      window.removeEventListener('scroll', handleViewportChange, true)
    }
  }, [open, updatePosition])

  useEffect(() => {
    if (!open) return
    const handleOutsidePress = (event: PointerEvent) => {
      if (anchorRef.current?.contains(event.target as Node)) return
      setOpen(false)
    }
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('pointerdown', handleOutsidePress, true)
    document.addEventListener('keydown', handleEscape)
    return () => {
      document.removeEventListener('pointerdown', handleOutsidePress, true)
      document.removeEventListener('keydown', handleEscape)
    }
  }, [open])

  useEffect(() => {
    if (open) return
    setPosition((current) =>
      current.ready ? { top: 0, left: 0, ready: false } : current,
    )
  }, [open])

  const handlePointerEnter = (event: ReactPointerEvent<HTMLSpanElement>) => {
    if (event.pointerType === 'mouse') setOpen(true)
  }

  const handlePointerLeave = (event: ReactPointerEvent<HTMLSpanElement>) => {
    if (event.pointerType === 'mouse') setOpen(false)
  }

  const handlePointerDown = (event: ReactPointerEvent<HTMLSpanElement>) => {
    if (event.pointerType !== 'mouse') setOpen(true)
  }

  const handleFocus = (event: ReactFocusEvent<HTMLSpanElement>) => {
    if (
      event.target instanceof HTMLElement &&
      event.target.matches(':focus-visible')
    ) {
      setOpen(true)
    }
  }

  const handleBlur = (event: ReactFocusEvent<HTMLSpanElement>) => {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
      setOpen(false)
    }
  }

  const existingDescription = children.props['aria-describedby']
  const describedBy =
    [existingDescription, open ? tooltipId : null].filter(Boolean).join(' ') ||
    undefined
  const trigger = cloneElement(children, {
    'aria-describedby': describedBy,
  })

  return (
    <span
      ref={anchorRef}
      className={`floating-hint${className ? ` ${className}` : ''}`}
      onPointerEnter={handlePointerEnter}
      onPointerLeave={handlePointerLeave}
      onPointerDown={handlePointerDown}
      onFocus={handleFocus}
      onBlur={handleBlur}
    >
      {trigger}
      {open &&
        createPortal(
          <div
            ref={bubbleRef}
            id={tooltipId}
            role="tooltip"
            className="floating-hint-bubble"
            style={{
              top: position.top,
              left: position.left,
              visibility: position.ready ? 'visible' : 'hidden',
            }}
          >
            {content}
          </div>,
          document.body,
        )}
    </span>
  )
}
