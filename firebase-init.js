// Loads the public Firebase web configuration from the Vercel serverless endpoint.
window.odrsFirebaseReady = (async () => {
  const response = await fetch("/api/firebase-config", {
    method: "GET",
    headers: { Accept: "application/json" },
    cache: "no-store"
  });

  if (!response.ok) {
    const details = await response.json().catch(() => ({}));
    throw new Error(details.error || "Unable to load Firebase configuration.");
  }

  const config = await response.json();
  const app = firebase.apps.length ? firebase.app() : firebase.initializeApp(config);
  window.odrsFirebaseApp = app;
  window.odrsFirebaseAuth = firebase.auth();
  return window.odrsFirebaseAuth;
})();
