// Teil des Service Workers (eingebunden über workbox.importScripts in vite.config.ts).
// Zeigt die Erinnerung an, die die Edge Function "erinnerungen" schickt: { tag: 'JJJJ-MM-TT', inhalt }.

/** „Morgen“ stimmt nur am Abend vorher. War das Handy aus, kommt die Nachricht erst am Tag selbst an. */
function titel(tag) {
  const jetzt = new Date()
  const iso = (d) => d.toLocaleDateString('sv-SE') // schwedisches Format = JJJJ-MM-TT, in Ortszeit
  if (tag === iso(jetzt)) return 'Heute steht an'
  if (tag === iso(new Date(jetzt.getFullYear(), jetzt.getMonth(), jetzt.getDate() + 1))) return 'Morgen steht an'
  const [, m, t] = tag.split('-')
  return `Am ${t}.${m}. steht an`
}

self.addEventListener('push', (e) => {
  const { tag, inhalt } = e.data.json()
  e.waitUntil(
    self.registration.showNotification(titel(tag), {
      body: inhalt,
      icon: 'pwa-192x192.png',
      lang: 'de',
      tag: `erinnerung-${tag}`,
    }),
  )
})

// Antippen öffnet den Kalender (Startseite), möglichst im schon offenen Fenster.
self.addEventListener('notificationclick', (e) => {
  e.notification.close()
  const kalender = self.registration.scope
  e.waitUntil(
    self.clients.matchAll({ type: 'window' }).then(async ([fenster]) => {
      if (!fenster) return self.clients.openWindow(kalender)
      await fenster.focus()
      return fenster.navigate(kalender)
    }),
  )
})
