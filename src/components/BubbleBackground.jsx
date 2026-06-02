import { useState, useCallback } from 'react'

const BUBBLE_COUNT = 18

function mkBubble(id) {
  return {
    id,
    size:     Math.floor(Math.random() * 58) + 18,
    x:        Math.random() * 93,
    opacity:  (Math.random() * 0.22) + 0.08,
    duration: Math.floor(Math.random() * 9) + 8,
    delay:    -(Math.random() * 16),
    popped:   false,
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
      setBubbles(prev =>
        prev.map(b => b.id === id ? { ...mkBubble(id) } : b)
      )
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
            backgroundColor: `rgba(6, 182, 212, ${b.opacity})`,
            border:          `1.5px solid rgba(6, 182, 212, ${Math.min(b.opacity * 2.8, 0.55)})`,
            pointerEvents:   'auto',
            cursor:          'pointer',
            '--dur':         `${b.duration}s`,
            '--del':         `${b.delay}s`,
            '--op':          b.opacity,
          }}
        />
      ))}
    </div>
  )
}
