// Guarda la aplicación para abrirla sin red. Los datos (/api) nunca se guardan aquí.
const CACHE = 'axioma-app-v3'

self.addEventListener('install', (evento) => {
  evento.waitUntil(caches.open(CACHE).then((cache) => cache.add('/')).then(() => self.skipWaiting()))
})

self.addEventListener('activate', (evento) => {
  evento.waitUntil(
    caches.keys()
      .then((claves) => Promise.all(claves.filter((clave) => clave !== CACHE).map((clave) => caches.delete(clave))))
      .then(() => self.clients.claim())
  )
})

self.addEventListener('fetch', (evento) => {
  const { request } = evento
  const { origin, pathname } = new URL(request.url)
  if (request.method !== 'GET' || origin !== self.location.origin || /^\/(api|oauth2|login)\//.test(pathname)) return

  if (request.mode === 'navigate') {
    evento.respondWith(
      fetch(request).then((respuesta) => {
        if (respuesta.ok && !respuesta.redirected) {
          const copia = respuesta.clone()
          evento.waitUntil(caches.open(CACHE).then((cache) => cache.put('/', copia)))
        }
        return respuesta
      }).catch(async () => (await caches.match('/')) ?? Response.error())
    )
    return
  }

  // Los archivos de /assets llevan una huella en el nombre: su contenido no cambia.
  if (pathname.startsWith('/assets/')) {
    evento.respondWith(caches.match(request).then((guardada) => guardada ?? fetch(request).then((respuesta) => {
      if (respuesta.ok) {
        const copia = respuesta.clone()
        evento.waitUntil(caches.open(CACHE).then((cache) => cache.put(request, copia)))
      }
      return respuesta
    })))
  }
})
