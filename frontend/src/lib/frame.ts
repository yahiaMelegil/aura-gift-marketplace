/**
 * One scroll and resize listener and one animation frame for everything that follows the page.
 * Each subscriber reads the layout first and writes afterwards, so a write never forces the next
 * reader to lay the page out again.
 */
type Task = { read: () => unknown; write: (value: unknown) => void }

const tasks = new Set<Task>()
let frame = 0

const run = () => {
  frame = 0
  const values = [...tasks].map((task) => [task, task.read()] as const)
  for (const [task, value] of values) task.write(value)
}

export const scheduleFrame = () => {
  if (!frame) frame = requestAnimationFrame(run)
}

/** Runs once now, then on every scroll or resize. Returns the way to stop. */
export function onFrame<T>(read: () => T, write: (value: T) => void) {
  const task: Task = { read, write: write as (value: unknown) => void }
  if (tasks.size === 0) {
    window.addEventListener('scroll', scheduleFrame, { passive: true })
    window.addEventListener('resize', scheduleFrame)
  }
  tasks.add(task)
  write(read())
  return () => {
    tasks.delete(task)
    if (tasks.size > 0) return
    cancelAnimationFrame(frame)
    frame = 0
    window.removeEventListener('scroll', scheduleFrame)
    window.removeEventListener('resize', scheduleFrame)
  }
}
