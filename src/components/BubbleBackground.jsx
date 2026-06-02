import { useState, useCallback } from 'react'

const BUBBLE_COUNT = 18

function mkBubble(id) {
  const isAmber = Math.random() > 0.72
  return {
    id,
    size:     Math.floor(Math.random() * 58) + 18,
    x:        Math.random() * 93,
    opacity:  (Math.random() * 0.2) + 0.07,
    duration: Math.floor(Math.random() * 9) + 8,
    delay:    -(Math.random() * 16),
    popped:   false,
    isAmber,
  }
}

export default function BubbleBackground() {
  const [bubbles, setBubbles] = useState(() =>
    Array.from({ length: BUBBLE_COUNT }, (_, i) => mkBubble(i))
  )

  const pop = useCallback((id) => {
    setBubbles(prev =>
      prev.map(b => b.id === id && !b.popped ? { ...b, popped: true } : b)
    )
    setTimeout(() => {
      setBubbles(prev => prev.map(b => b.id === id ? { ...mkBubble(id) } : b))
    }, 420)
  }, [])

  return (
    <div
      className="fixed inset-0 overflow-hidden"
      style={{ zIndex: 0, pointerEvents: 'none' }}
      aria-hidden="true"
    >
      {bubbles.map(b => (
        <div
          key={b.id}
          onClick={() => pop(b.id)}
          className={`absolute rounded-full ${b.popped ? 'bubble-pop' : 'bubble-float'}`}
          style={{
            width:           b.size,
            height:          b.size,
            left:            `${b.x}%`,
            bottom:          '-12%',
            backgroundColor: b.isAmber
              ? `rgba(251, 191, 36, ${b.opacity})`
              : `rgba(37, 99, 235, ${b.opacity})`,
            border: b.isAmber
              ? `1.5px solid rgba(245, 158, 11, ${Math.min(b.opacity * 2.8, 0.5)})`
              : `1.5px solid rgba(37, 99, 235, ${Math.min(b.opacity * 2.8, 0.5)})`,
            pointerEvents: 'auto',
            cursor:         'pointer',
            '--dur':         `${b.duration}s`,
            '--del':         `${b.delay}s`,
            '--op':          b.opacity,
          }}
        />
      ))}
    </div>
  )
}
