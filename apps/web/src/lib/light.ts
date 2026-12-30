/** The kinds of light, in the order in which the button changes them. */
export const LIGHTS = ['day', 'evening', 'night'] as const
export type Light = (typeof LIGHTS)[number]

/** The light that fits an hour of the day, from 0 to 23. */
export function lightAt(hour: number): Light {
  if (hour >= 6 && hour < 17) return 'day'
  return hour >= 17 && hour < 21 ? 'evening' : 'night'
}

/**
 * Runs in the <head>, before the browser paints anything, because the server
 * doesn't know the visitor's hour. It is text and not a function, so that it
 * works before the other scripts have arrived. Its hours are those of `lightAt`,
 * and a test compares the two.
 */
export const LIGHT_SCRIPT = `(function () {
  var hour = new Date().getHours()
  var light = hour > 5 && hour < 17 ? 'day' : hour > 16 && hour < 21 ? 'evening' : 'night'
  try {
    var chosen = localStorage.getItem('light')
    if (/^(day|evening|night)$/.test(chosen)) light = chosen
  } catch (error) {}
  document.documentElement.dataset.light = light
})()`

/** Goes on to the next light and remembers it on this device. */
export function changeLight(): void {
  const page = document.documentElement
  const now = LIGHTS.indexOf(page.dataset.light as Light)
  const next = LIGHTS[(now + 1) % LIGHTS.length] ?? 'day'
  page.dataset.light = next
  try {
    // Back at the light of the hour, the clock takes over again.
    if (next === lightAt(new Date().getHours()))
      localStorage.removeItem('light')
    else localStorage.setItem('light', next)
  } catch {
    // Some browsers forbid storage. The light still changes on this page.
  }
}
