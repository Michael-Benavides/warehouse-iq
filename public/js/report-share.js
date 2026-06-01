(function () {
  function showFeedback(el, text, ok) {
    if (!el) return;
    el.hidden = false;
    el.textContent = text;
    el.className = 'tiny ' + (ok ? 'share-ok' : 'share-err');
    setTimeout(() => {
      el.hidden = true;
    }, 3500);
  }

  async function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return;
    }
    const ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
  }

  document.querySelectorAll('[data-report-share]').forEach((panel) => {
    const pdfUrl = panel.dataset.pdfUrl;
    const xlsxUrl = panel.dataset.xlsxUrl;
    const pageUrl = panel.dataset.pageUrl || window.location.href;
    const title = panel.dataset.reportTitle || 'Reporte WarehouseIQ';
    const feedback = panel.querySelector('.share-feedback');

    panel.querySelector('[data-share="copy-pdf"]')?.addEventListener('click', async () => {
      try {
        await copyText(pdfUrl);
        showFeedback(feedback, 'Enlace PDF copiado al portapapeles.', true);
      } catch {
        showFeedback(feedback, 'No se pudo copiar el enlace.', false);
      }
    });

    panel.querySelector('[data-share="copy-page"]')?.addEventListener('click', async () => {
      try {
        await copyText(pageUrl);
        showFeedback(feedback, 'Enlace de la página copiado.', true);
      } catch {
        showFeedback(feedback, 'No se pudo copiar el enlace.', false);
      }
    });

    panel.querySelector('[data-share="whatsapp"]')?.addEventListener('click', () => {
      const text = `${title}\nPDF: ${pdfUrl}\nExcel: ${xlsxUrl}`;
      window.open('https://wa.me/?text=' + encodeURIComponent(text), '_blank', 'noopener');
    });

    panel.querySelector('[data-share="native"]')?.addEventListener('click', async () => {
      const shareData = {
        title,
        text: title,
        url: pdfUrl,
      };
      if (navigator.share) {
        try {
          await navigator.share(shareData);
        } catch (e) {
          if (e.name !== 'AbortError') {
            try {
              await copyText(pdfUrl);
              showFeedback(feedback, 'Enlace copiado (compartir no disponible).', true);
            } catch {
              showFeedback(feedback, 'No se pudo compartir.', false);
            }
          }
        }
      } else {
        try {
          await copyText(pdfUrl);
          showFeedback(feedback, 'Enlace PDF copiado. Péguelo en la app que prefiera.', true);
        } catch {
          showFeedback(feedback, 'Compartir no disponible en este navegador.', false);
        }
      }
    });
  });
})();
