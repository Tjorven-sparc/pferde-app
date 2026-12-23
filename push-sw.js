// Teil des Service Workers (eingebunden über workbox.importScripts in vite.config.ts).
// Zeigt an, was die Edge Function "erinnerungen" schickt:
// Erinnerung { tag: 'JJJJ-MM-TT', inhalt } oder neuer Eintrag { titel, tag, inhalt }.

/** „Morgen“ stimmt nur am Abend vorher. War das Handy aus, kommt die Nachricht erst am Tag selbst an. */
function erinnerungTitel(tag) {
  const jetzt = new Date()
  const iso = (d) => d.toLocaleDateString('sv-SE') // schwedisches Format = JJJJ-MM-TT, in Ortszeit
  if (tag === iso(jetzt)) return 'Heute steht an'
  if (tag === iso(new Date(jetzt.getFullYear(), jetzt.getMonth(), jetzt.getDate() + 1))) return 'Morgen steht an'
  const [, m, t] = tag.split('-')
  return `Am ${t}.${m}. steht an`
}

/**
 * Eine „1“ am App-Symbol, bis die App geöffnet wird (gelöscht in src/lib/push.ts).
 * Android kennt das nicht und zählt von selbst die offenen Nachrichten. Ein Fehler hier darf die Nachricht nicht stören.
 */
async function symbolMarkieren() {
  try {
    await self.navigator.setAppBadge?.(1)
  } catch {
    // Dann eben ohne Zahl.
  }
}

self.addEventListener('push', (e) => {
  const { titel, tag, inhalt } = e.data.json()
  e.waitUntil(
    Promise.all([
      self.registration.showNotification(titel ?? erinnerungTitel(tag), {
        body: inhalt,
        icon: 'pwa-192x192.png',
        // Hufeisen für die Leiste oben am Handy. Android nutzt nur die Form, nicht die Farbe.
        badge: 'leiste-96x96.png',
        lang: 'de',
        // Neue Einträge ersetzen sich nicht gegenseitig.
        tag: titel ? undefined : `erinnerung-${tag}`,
      }),
      symbolMarkieren(),
    ]),
  )
})

/** Entfernt alle offenen Nachrichten der App, damit die Zahl am App-Symbol verschwindet. */
async function nachrichtenSchliessen() {
  for (const n of await self.registration.getNotifications()) n.close()
  await self.navigator.clearAppBadge?.().catch(() => {})
}

// Antippen öffnet den Kalender (Startseite), möglichst im schon offenen Fenster.
self.addEventListener('notificationclick', (e) => {
  e.notification.close()
  e.waitUntil(nachrichtenSchliessen())
  const kalender = self.registration.scope
  e.waitUntil(
    self.clients.matchAll({ type: 'window' }).then(async ([fenster]) => {
      if (!fenster) return self.clients.openWindow(kalender)
      await fenster.focus()
      return fenster.navigate(kalender)
    }),
  )
})
