import { useEffect, useRef } from 'react'

export default function SpaceBg() {
  const ref = useRef(null)

  useEffect(() => {
    const canvas = ref.current
    const ctx = canvas.getContext('2d')
    const W = canvas.width  = window.innerWidth
    const H = canvas.height = window.innerHeight

    ctx.fillStyle = '#030303'
    ctx.fillRect(0, 0, W, H)

    const g1 = ctx.createRadialGradient(W*.05, H*.05, 0, W*.05, H*.05, W*.55)
    g1.addColorStop(0, 'rgba(30,80,160,0.22)'); g1.addColorStop(1, 'transparent')
    ctx.fillStyle = g1; ctx.fillRect(0, 0, W, H)

    const g2 = ctx.createRadialGradient(W*.98, H*.92, 0, W*.98, H*.92, W*.45)
    g2.addColorStop(0, 'rgba(79,70,229,0.14)'); g2.addColorStop(1, 'transparent')
    ctx.fillStyle = g2; ctx.fillRect(0, 0, W, H)

    const rng = (a, b) => Math.random() * (b - a) + a
    for (let i = 0; i < 700; i++) {
      const bright = Math.random()
      const r = bright < .84 ? rng(.1,.5) : bright < .96 ? rng(.5,1.1) : rng(1.1,1.8)
      const a = bright < .84 ? rng(.08,.28) : bright < .96 ? rng(.28,.55) : rng(.55,.9)
      const blue = bright > .9 ? Math.floor(rng(180,255)) : 255
      ctx.beginPath(); ctx.arc(rng(0,W), rng(0,H), r, 0, Math.PI*2)
      ctx.fillStyle = `rgba(${blue},${blue},255,${a})`; ctx.fill()
    }
    for (let i = 0; i < 7; i++) {
      const x=rng(60,W-60), y=rng(60,H-60)
      ctx.beginPath(); ctx.arc(x,y,1.6,0,Math.PI*2)
      ctx.fillStyle='rgba(210,230,255,0.95)'; ctx.fill()
      ctx.strokeStyle='rgba(180,210,255,0.15)'; ctx.lineWidth=0.5
      ctx.beginPath(); ctx.moveTo(x-18,y); ctx.lineTo(x+18,y); ctx.stroke()
      ctx.beginPath(); ctx.moveTo(x,y-18); ctx.lineTo(x,y+18); ctx.stroke()
    }
  }, [])

  return (
    <>
      {/* Stars canvas */}
      <canvas ref={ref} style={{
        position:'fixed', inset:0, width:'100%', height:'100%',
        zIndex:0, pointerEvents:'none', opacity:0.85,
      }}/>

      {/* Grain overlay — matches landing page */}
      <div aria-hidden="true" style={{
        position:'fixed', inset:0, zIndex:1, pointerEvents:'none',
        opacity:0.045,
        backgroundImage:`url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.75' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`,
        backgroundSize:'200px 200px',
      }}/>

      {/* Grid lines — matches landing page */}
      <div aria-hidden="true" style={{
        position:'fixed', inset:0, zIndex:1, pointerEvents:'none',
        backgroundImage:'linear-gradient(rgba(255,255,255,0.028) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.028) 1px, transparent 1px)',
        backgroundSize:'80px 80px',
      }}/>
    </>
  )
}
