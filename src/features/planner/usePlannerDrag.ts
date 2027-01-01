import { useEffect, useRef, useState, type MouseEvent, type PointerEvent, type RefObject } from 'react'
import { DAY, MAX_BLOCK } from '../../ui/time'
import type { Block } from './schedule'

type Mode = 'move' | 'resize' | 'schedule'
export type DropTarget = Block | {gap:number; row?:string}
interface Drag {
  source: Block
  mode: Mode
  x: number
  y: number
  target: DropTarget | null
  row?: string
  label?: {left:number;top:number}
}

// The timeline uses one pixel per minute. Snap to five-minute intervals.
const snap = (pixels: number) => Math.round(pixels / 5) * 300
const edge = (p:number, start:number, end:number) =>
  Math.max(-9,Math.min(0,(p-start)/4)) + Math.min(9,Math.max(0,(p-end)/4))

export function usePlannerDrag(scroll: RefObject<HTMLDivElement | null>, drop: (source: Block, target: DropTarget) => void) {
  const [drag, setDrag] = useState<Drag | null>(null)
  const cleanup = useRef<(() => void) | null>(null)
  const moved = useRef(false)
  useEffect(() => () => cleanup.current?.(), [])

  function begin(event: PointerEvent<HTMLElement>, source: Block, mode: Mode) {
    if (event.button !== 0 || !event.isPrimary || cleanup.current) return
    const el = event.currentTarget
    const viewport = scroll.current!
    const row = el.closest<HTMLElement>('[data-row]')?.dataset.row
    const {clientX: startX, clientY: startY, pointerId} = event
    const offset = mode === 'move' ? startY - el.getBoundingClientRect().top : 0
    const initialScroll = viewport.scrollTop
    let x = startX, y = startY, frame = 0
    moved.current = false
    el.setPointerCapture(pointerId)

    function locate(): DropTarget | null {
      if (mode === 'resize') {
        const delta = snap(y - startY + viewport.scrollTop - initialScroll)
        return {...source, seconds: Math.min(DAY - source.startSeconds, MAX_BLOCK, Math.max(60, source.seconds + delta))}
      }
      const hit = document.elementFromPoint(x,y)
      const list = hit?.closest('[data-unschedule]')
      if (list) {
        const rows = Array.from(list.querySelectorAll<HTMLElement>('[data-row]'))
        const gap = rows.findIndex(item=>{
          const box = item.getBoundingClientRect()
          // At the centre of a row, favour the direction of travel.
          return y < box.top + box.height/2 + (row && y < startY ? 2 : 0)
        })
        return {gap:gap < 0 ? rows.length : gap,row}
      }
      const lane = hit?.closest<HTMLElement>('.lane')
      if (!lane?.dataset.day) return null
      const top = y - lane.getBoundingClientRect().top - offset
      const startSeconds = Math.max(0, Math.min(DAY - source.seconds, snap(top)))
      return {...source, date:lane.dataset.day, startSeconds}
    }

    function draw() {
      frame = 0
      const rect = viewport.getBoundingClientRect()
      // On small screens the task list may be a page below the calendar.
      if (mode === 'schedule' && (y < 50 || y > window.innerHeight-44)) {
        const before = window.scrollY
        window.scrollBy(0,edge(y,50,window.innerHeight-44))
        if (window.scrollY !== before) frame = requestAnimationFrame(draw)
      } else if (x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom &&
          !document.elementFromPoint(x,y)?.closest('[data-unschedule]')) {
        const dy = edge(y,rect.top+70,rect.bottom-32)
        const dx = mode === 'resize' ? 0 : edge(x,rect.left+100,rect.right-26)
        const {scrollTop,scrollLeft} = viewport
        viewport.scrollBy(dx,dy)
        if (viewport.scrollTop !== scrollTop || viewport.scrollLeft !== scrollLeft) frame = requestAnimationFrame(draw)
      }
      const target = locate()
      let label
      if (target && 'date' in target) {
        const lane = viewport.querySelector<HTMLElement>('[data-day="'+target.date+'"]')!.getBoundingClientRect()
        const top = lane.top + target.startSeconds / 60
        const bottom = top + target.seconds / 60
        const minY = Math.max(rect.top + 45,4)
        const maxY = Math.min(rect.bottom,window.innerHeight)-24
        if (lane.width < 180 || target.seconds < 1200 || top < minY || bottom > maxY) {
          // Keep the compact range attached to the block and inside the visible calendar.
          label = {
            left:Math.max(rect.left+6,Math.min(rect.right-168,lane.left+5)),
            top:Math.max(minY,Math.min(maxY,bottom < maxY ? bottom+3 : top-24)),
          }
        }
      }
      setDrag({source,mode,x,y,target,row,label})
    }

    function move(e: globalThis.PointerEvent) {
      if (e.pointerId !== pointerId) return
      x = e.clientX
      y = e.clientY
      if (!moved.current && Math.hypot(x-startX,y-startY) < 4) return
      moved.current = true
      if (!frame) frame = requestAnimationFrame(draw)
    }

    function finish(e: globalThis.PointerEvent) {
      if (e.pointerId !== pointerId) return
      x = e.clientX
      y = e.clientY
      const target = moved.current && locate()
      cancel()
      if (target) drop(source,target)
    }

    function escape(e: KeyboardEvent) {
      if (e.key === 'Escape') cancel()
    }

    function cancel() {
      cancelAnimationFrame(frame)
      el.removeEventListener('pointermove',move)
      el.removeEventListener('pointerup',finish)
      el.removeEventListener('lostpointercapture',cancel)
      window.removeEventListener('keydown',escape)
      window.removeEventListener('blur',cancel)
      cleanup.current = null
      setDrag(null)
    }
    cleanup.current = cancel
    el.addEventListener('pointermove',move)
    el.addEventListener('pointerup',finish)
    el.addEventListener('lostpointercapture',cancel)
    window.addEventListener('keydown',escape)
    window.addEventListener('blur',cancel)
  }

  function handle(block:Block | (()=>Block), mode:Mode, click?:()=>void) {
    return {
      onPointerDown:(e:PointerEvent<HTMLElement>) => begin(e,typeof block === 'function' ? block() : block,mode),
      onClick:(e:MouseEvent) => { if (!e.detail || !moved.current) click?.() },
    }
  }
  return {drag,handle}
}
