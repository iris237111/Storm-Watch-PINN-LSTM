import { useEffect, useRef } from 'react'

export default function StarCanvas() {
  const ref = useRef(null)

  useEffect(() => {
    const canvas = ref.current
    const ctx = canvas.getContext('2d')
    let raf

    const resize = () => {
      canvas.width  = window.innerWidth
      canvas.height = window.innerHeight
    }
    resize()
    window.addEventListener('resize', resize)

    // Static stars
    const stars = Array.from({ length: 350 }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      r: Math.random() * 1.6 + 0.2,
      a: Math.random(),
      da: (Math.random() - 0.5) * 0.008,
    }))

    // Shooting stars
    const shoots = []
    const spawnShoot = () => {
      if (shoots.length < 3) {
        shoots.push({
          x: Math.random() * canvas.width,
          y: Math.random() * canvas.height * 0.5,
          len: Math.random() * 120 + 60,
          speed: Math.random() * 8 + 5,
          a: 1,
        })
      }
    }
    const shootInterval = setInterval(spawnShoot, 3200)

    // Nebula blobs (painted once, static)
    const nebulaCanvas = document.createElement('canvas')
    nebulaCanvas.width  = canvas.width
    nebulaCanvas.height = canvas.height
    const nc = nebulaCanvas.getContext('2d')
    const nebulaBlobs = [
      { x: 0.15, y: 0.25, r: 260, c: 'rgba(124,77,255,0.04)' },
      { x: 0.75, y: 0.6,  r: 320, c: 'rgba(0,212,255,0.035)'},
      { x: 0.5,  y: 0.85, r: 200, c: 'rgba(255,107,53,0.03)' },
    ]
    nebulaBlobs.forEach(b => {
      const g = nc.createRadialGradient(
        b.x * nebulaCanvas.width, b.y * nebulaCanvas.height, 0,
        b.x * nebulaCanvas.width, b.y * nebulaCanvas.height, b.r
      )
      g.addColorStop(0, b.c)
      g.addColorStop(1, 'transparent')
      nc.fillStyle = g
      nc.fillRect(0, 0, nebulaCanvas.width, nebulaCanvas.height)
    })

    let frame = 0
    const draw = () => {
      frame++
      // Only redraw every 2nd frame for performance
      if (frame % 2 === 0) {
        ctx.fillStyle = 'rgba(0,8,20,0.25)'
        ctx.fillRect(0, 0, canvas.width, canvas.height)
        ctx.drawImage(nebulaCanvas, 0, 0)

        stars.forEach(s => {
          s.a += s.da
          if (s.a <= 0.05 || s.a >= 1) s.da *= -1
          ctx.beginPath()
          ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2)
          ctx.fillStyle = `rgba(200,230,255,${s.a.toFixed(2)})`
          ctx.fill()
        })

        for (let i = shoots.length - 1; i >= 0; i--) {
          const s = shoots[i]
          ctx.beginPath()
          ctx.moveTo(s.x, s.y)
          ctx.lineTo(s.x - s.len, s.y - s.len * 0.3)
          const g = ctx.createLinearGradient(s.x, s.y, s.x - s.len, s.y - s.len * 0.3)
          g.addColorStop(0, `rgba(0,212,255,${s.a.toFixed(2)})`)
          g.addColorStop(1, 'transparent')
          ctx.strokeStyle = g
          ctx.lineWidth = 1.5
          ctx.stroke()
          s.x += s.speed
          s.y += s.speed * 0.3
          s.a -= 0.015
          if (s.a <= 0 || s.x > canvas.width) shoots.splice(i, 1)
        }
      }

      raf = requestAnimationFrame(draw)
    }

    // Initial fill
    ctx.fillStyle = '#000814'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    draw()

    return () => {
      cancelAnimationFrame(raf)
      clearInterval(shootInterval)
      window.removeEventListener('resize', resize)
    }
  }, [])

  return (
    <canvas
      ref={ref}
      style={{ position: 'fixed', inset: 0, zIndex: 0, pointerEvents: 'none' }}
    />
  )
}
