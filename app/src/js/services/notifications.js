import { reactive } from 'vue'

export const notification = reactive({ message: '', kind: 'info', id: 0 })

let timeout

export function notify(message, kind = 'info') {
  window.clearTimeout(timeout)
  notification.message = message
  notification.kind = kind
  notification.id += 1
  timeout = window.setTimeout(() => {
    notification.message = ''
  }, 4200)
}
