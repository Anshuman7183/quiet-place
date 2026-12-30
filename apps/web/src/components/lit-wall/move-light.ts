const QUIET_FOR = 3500 // milliseconds without the pointer, until it drifts
const STEPS = 64 // straight pieces that make one smooth wave
const LOOP = { x: 2 * Math.PI * 3800, y: 2 * Math.PI * 5100 } // milliseconds

type Place = { x: number; y: number } // in pixels, from where the CSS puts it

/**
 * Moves the light until the returned function is called. The slow drift is an
 * animation of the browser, which runs beside the page and costs it nothing. With a
 * new place from JavaScript in every frame, a phone was busy all the time. So
 * that happens only while a pointer leads the light, and until it is back.
 */
export function moveLight(element: HTMLElement, room: HTMLElement) {
  const began = performance.now()
  let path = drift(element, room)
  let now = placeOf(element)
  let animations: Animation[] = []
  let goal: Place | null = null // where the pointer is
  let lastMove = -Infinity
  let frame = 0
  let isVisible = true

  function startDrift() {
    stopDrift()
    const waves = [
      ['translate', LOOP.x, (part: number) => `${path(part * LOOP.x).x}px 0`],
      [
        'transform',
        LOOP.y,
        (part: number) => `translateY(${path(part * LOOP.y).y}px)`,
      ],
    ] as const
    animations = waves.map(([property, duration, at]) => {
      const animation = element.animate(
        Array.from({ length: STEPS + 1 }, (_, step) => ({
          [property]: at(step / STEPS),
        })),
        { duration, iterations: Infinity },
      )
      animation.currentTime = performance.now() - began
      if (!isVisible) animation.pause()
      return animation
    })
    element.style.transform = ''
  }

  function stopDrift() {
    if (animations.length > 0) now = placeOf(element)
    animations.forEach((animation) => animation.cancel())
    animations = []
    put()
  }

  const put = () => {
    element.style.transform = `translate(${now.x}px, ${now.y}px)`
  }

  // One frame of the way to the pointer, or back to the drift.
  let before = path(0)
  function step(time: number) {
    const drifting = path(time - began)
    if (goal && time - lastMove < QUIET_FOR) {
      now.x += (goal.x - now.x) * 0.06
      now.y += (goal.y - now.y) * 0.06
    } else {
      goal = null
      now.x = drifting.x + (now.x - before.x) * 0.94
      now.y = drifting.y + (now.y - before.y) * 0.94
      if (Math.hypot(now.x - drifting.x, now.y - drifting.y) < 0.5) {
        startDrift()
        return
      }
    }
    before = drifting
    put()
    frame = requestAnimationFrame(step)
  }

  function lead() {
    stopDrift()
    before = path(performance.now() - began)
    cancelAnimationFrame(frame)
    frame = requestAnimationFrame(step)
  }

  const follow = (event: PointerEvent) => {
    const { left, top } = room.getBoundingClientRect()
    goal = {
      x: event.clientX - left - element.offsetLeft,
      y: event.clientY - top - element.offsetTop,
    }
    lastMove = performance.now()
    if (animations.length > 0) lead()
  }

  // Stands still while the wall is outside the window.
  const watch = new IntersectionObserver(([entry]) => {
    isVisible = entry?.isIntersecting ?? true
    if (animations.length > 0) {
      if (isVisible) startDrift()
      else animations.forEach((animation) => animation.pause())
    }
  })
  const resize = new ResizeObserver(() => {
    path = drift(element, room)
    if (animations.length > 0) startDrift()
  })

  // After a pause it goes on from where it stands.
  if (Math.hypot(now.x, now.y) < 1) startDrift()
  else lead()
  watch.observe(room)
  resize.observe(room)
  room.addEventListener('pointermove', follow)
  return () => {
    watch.disconnect()
    resize.disconnect()
    cancelAnimationFrame(frame)
    room.removeEventListener('pointermove', follow)
    stopDrift()
  }
}

/** Where it is now, also in the middle of an animation. */
function placeOf(element: HTMLElement): Place {
  const { translate, transform } = getComputedStyle(element)
  const { e, f } = new DOMMatrix(transform === 'none' ? '' : transform)
  const [x = 0, y = 0] =
    translate === 'none' ? [] : translate.split(' ').map(parseFloat)
  return { x: x + e, y: y + f }
}

/**
 * A slow loop over the part of the wall that has no words on it. It begins where
 * the CSS puts the light.
 */
function drift(element: HTMLElement, room: HTMLElement) {
  const { clientWidth: width, clientHeight: height } = room
  const { offsetLeft: left, offsetTop: top } = element
  const isPhone = window.innerWidth <= 800
  const [x, wide, y, high] = isPhone
    ? ([0.5, 0.34, 0.22, 0.1] as const)
    : ([0.7, 0.2, 0.45, 0.24] as const)
  const startX = Math.asin(within((left / width - x) / wide))
  const startY = Math.acos(within((top / height - y) / high))
  return (time: number): Place => ({
    x:
      (x + Math.sin((time / LOOP.x) * 2 * Math.PI + startX) * wide) * width -
      left,
    y:
      (y + Math.cos((time / LOOP.y) * 2 * Math.PI + startY) * high) * height -
      top,
  })
}

const within = (part: number) => Math.min(Math.max(part, -1), 1)
