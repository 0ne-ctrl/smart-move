// ============================================================
// SERVICE WORKER: fa funzionare Smart Move anche senza rete (app installata o pagina già visitata).
// Strategia "prima la rete": se c'è connessione scarica sempre i file aggiornati e ne tiene una copia;
// senza connessione, o se la rete non risponde entro 3 secondi, usa la copia. Così dopo un push non serve cambiare versione a mano.
// I percorsi sono relativi: il sito funziona sia alla radice (smart-move.it) sia in una sottocartella.
// ============================================================
const CACHE = 'smart-move';
// Tutti i file del sito, salvati subito all'installazione: offline funziona già dalla seconda apertura.
// Se aggiungi un file al sito (es. un nuovo modulo in js/), aggiungilo anche qui (test.js no: si usa solo in locale).
const FILES = ['./', 'index.html', 'style.css', 'manifest.webmanifest',
  'js/app.js', 'js/plan.js', 'js/holidays.js', 'js/i18n.js', 'js/sounds.js', 'js/ics.js', 'js/glass.js',
  'js/store.js', 'js/lang.js', 'js/audio.js', 'js/calendar.js', 'js/day-menu.js', 'js/legend.js', 'js/files.js',
  'js/ferie.js', 'js/onboarding.js', 'js/settings.js',
  'fonts/titillium-web-400.woff2', 'fonts/titillium-web-600.woff2', 'fonts/titillium-web-700.woff2',
  'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png'];

self.addEventListener('install', e => {
  // cache: 'reload' = scaricati davvero dal sito, non dalla cache normale del browser (che può averli vecchi di qualche minuto)
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))));
  self.skipWaiting(); // il nuovo service worker entra in funzione subito, senza aspettare che si chiudano le schede
});
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.location.origin)) return;
  // I video e le immagini di docs/ non fanno parte dell'app: niente copia (sono decine di MB)
  if (new URL(e.request.url).pathname.includes('/docs/')) return;
  // cache: 'no-cache' = chiede sempre al sito se il file è cambiato (se è uguale la risposta è vuota e veloce). Senza, per qualche
  // minuto dopo un push la cache del browser darebbe moduli vecchi insieme alla pagina nuova, e la pagina si romperebbe
  const net = fetch(e.request, { cache: 'no-cache' }).then(res => {
    // Copia aggiornata nella cache (solo risposte riuscite). waitUntil: il browser non ferma il service worker
    // (su telefono lo fa subito dopo la risposta) prima che la copia sia scritta
    // Il clone va fatto subito: dopo l'attesa di caches.open la pagina sta già leggendo la risposta e non si può più copiare
    if (res.ok) { const copy = res.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(e.request, copy))); }
    return res;
  });
  // Resta vivo finché la rete ha finito, anche se la pagina ha già avuto la copia salvata (rete lenta, sotto)
  e.waitUntil(net.catch(() => {}));
  // La copia salvata. ignoreSearch: "./?qualcosa" usa la copia di "./"
  const cached = () => caches.match(e.request, { ignoreSearch: true });
  // Rete lenta (es. una sola tacca): dopo 3 secondi usa la copia, se c'è; altrimenti continua ad aspettare la rete.
  // La rete intanto finisce e aggiorna la copia per la volta dopo. Senza rete: subito la copia.
  // Limite noto: subito dopo un push, con rete lenta, alcuni moduli possono arrivare nuovi dalla rete e altri vecchi
  // dalla copia (pagina bianca fino al ricaricamento). Se capita davvero, mettere la versione nei nomi dei file.
  e.respondWith(Promise.race([net, new Promise(ok => setTimeout(ok, 3000))])
    .then(res => res || cached().then(c => c || net))
    .catch(cached));
});
