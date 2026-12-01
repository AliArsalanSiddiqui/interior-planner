import { useEffect } from 'react'

// Close a popover when the user clicks anywhere outside it or presses Escape.
export function useDismiss(ref, open, onClose) {
  useEffect(() => {
    if (!open) return
    const down = (e) => { if (ref.current && !ref.current.contains(e.target)) onClose() }
    const key = (e) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('pointerdown', down)
    document.addEventListener('keydown', key)
    return () => { document.removeEventListener('pointerdown', down); document.removeEventListener('keydown', key) }
  }, [open, ref, onClose])
}
