if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    const banner = document.querySelector('#update-banner');
    const reloadButton = document.querySelector('#update-reload');
    let waitingWorker = null;
    let reloadRequested = false;

    function showUpdate(worker) {
      waitingWorker = worker;
      if (banner) banner.hidden = false;
    }

    navigator.serviceWorker
      .register('./sw.js')
      .then((registration) => {
        if (registration.waiting && navigator.serviceWorker.controller) {
          showUpdate(registration.waiting);
        }

        registration.addEventListener('updatefound', () => {
          const installing = registration.installing;
          if (!installing) return;
          installing.addEventListener('statechange', () => {
            if (installing.state === 'installed' && navigator.serviceWorker.controller) {
              showUpdate(installing);
            }
          });
        });

        if (reloadButton) {
          reloadButton.addEventListener('click', () => {
            if (!waitingWorker) return;
            reloadRequested = true;
            waitingWorker.postMessage({ type: 'SKIP_WAITING' });
          });
        }

        navigator.serviceWorker.addEventListener('controllerchange', () => {
          if (reloadRequested) window.location.reload();
        });
      })
      .catch(() => {
        // Offline shell is an enhancement; the app remains usable when registration fails.
      });
  });
}
