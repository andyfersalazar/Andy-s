import { useState, useCallback } from 'react'

const BUBBLE_COUNT = 18

function mkBubble(id) {
  const isOrange = Math.random() > 0.72
  return {
    id,
    size:     Math.floor(Math.random() * 58) + 18,
    x:        Math.random() * 93,
    opacity:  (Math.random() * 0.2) + 0.07,
    duration: Math.floor(Math.random() * 9) + 8,
    delay:    -(Math.random() * 16),
    popped:   false,
    isOrange,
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
            backgroundColor: b.isOrange
              ? `rgba(249, 115, 22, ${b.opacity})`
              : `rgba(5, 150, 105, ${b.opacity})`,
            border: b.isOrange
              ? `1.5px solid rgba(234, 88, 12, ${Math.min(b.opacity * 2.8, 0.5)})`
              : `1.5px solid rgba(5, 150, 105, ${Math.min(b.opacity * 2.8, 0.5)})`,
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
