// A closed document list would be missing on paper: open every list while printing, then close it again.
import { onBeforeUnmount, onMounted } from 'vue'

export function useOpenListsForPrint() {
  let opened: HTMLDetailsElement[] = []
  function open() {
    opened = [...document.querySelectorAll<HTMLDetailsElement>('main details:not([open])')]
    opened.forEach((d) => (d.open = true))
  }
  function restore() {
    opened.forEach((d) => (d.open = false))
    opened = []
  }
  onMounted(() => {
    window.addEventListener('beforeprint', open)
    window.addEventListener('afterprint', restore)
  })
  onBeforeUnmount(() => {
    window.removeEventListener('beforeprint', open)
    window.removeEventListener('afterprint', restore)
  })
}
