import { ScrollViewStyleReset } from 'expo-router/html';
import type { PropsWithChildren } from 'react';

/**
 * Customizes the root HTML document for the static web export (`npx expo
 * export -p web` / `npm run web`) — this is what turns the web build into
 * an installable PWA: manifest link, theme-color, apple-touch-icon meta
 * tags, and the service worker registration (public/sw.js). Native builds
 * never see this file at all (Expo Router only renders it for web).
 */
export default function Root({ children }: PropsWithChildren) {
  return (
    <html lang="fr">
      <head>
        <meta charSet="utf-8" />
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        <meta name="viewport" content="width=device-width, initial-scale=1, shrink-to-fit=no" />
        <meta name="theme-color" content="#0E7C61" />
        <meta
          name="description"
          content="Tarbiya — tuteur IA APC pour élèves sénégalais : révisions, exercices vérifiés et suivi de progression."
        />

        {/* PWA manifest + icons (public/manifest.json, public/icon-*.png) */}
        <link rel="manifest" href="/manifest.json" />
        <link rel="icon" href="/favicon.png" />
        <link rel="apple-touch-icon" href="/icon-192.png" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        <meta name="apple-mobile-web-app-title" content="Tarbiya" />
        <meta name="mobile-web-app-capable" content="yes" />

        {/* react-native-web's ScrollView needs the page itself to not
         * double-scroll — this resets a few default browser styles that
         * would otherwise fight react-native-web's own layout. */}
        <ScrollViewStyleReset />

        {/* Register the service worker (public/sw.js) — see that file's
         * own docstring for exactly what it does and does not cache. */}
        <script dangerouslySetInnerHTML={{ __html: SERVICE_WORKER_REGISTRATION }} />
      </head>
      <body>{children}</body>
    </html>
  );
}

const SERVICE_WORKER_REGISTRATION = `
if ('serviceWorker' in navigator) {
  window.addEventListener('load', function () {
    navigator.serviceWorker.register('/sw.js').catch(function () {
      // Non-fatal — the app still works as a plain web page without a
      // service worker, just without offline-shell/installability.
    });
  });
}
`;
