(() => {
  async function load() {
    const r = await fetch('/dashboard/charts.json');
    return r.json();
  }

  function chartDonut(ctx, data) {
    return new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels: data.stockCat.map((x) => x.nombre),
        datasets: [
          {
            data: data.stockCat.map((x) => Number(x.total)),
            backgroundColor: ['#6C3DE3', '#A855F7', '#3B82F6', '#EC4899', '#10B981', '#F59E0B'],
            borderColor: 'rgba(241,245,249,.12)',
            borderWidth: 1,
          },
        ],
      },
      options: {
        plugins: { legend: { labels: { color: '#F1F5F9' } } },
      },
    });
  }

  function chartBar(ctx, data) {
    return new Chart(ctx, {
      type: 'bar',
      data: {
        labels: data.labels.map((d) => d.slice(5)),
        datasets: [
          { label: 'Entradas', data: data.entradaSerie, backgroundColor: 'rgba(16,185,129,.65)' },
          { label: 'Salidas', data: data.salidaSerie, backgroundColor: 'rgba(236,72,153,.55)' },
        ],
      },
      options: {
        responsive: true,
        scales: {
          x: { ticks: { color: '#F1F5F9' }, grid: { color: 'rgba(241,245,249,.06)' } },
          y: { ticks: { color: '#F1F5F9' }, grid: { color: 'rgba(241,245,249,.06)' } },
        },
        plugins: { legend: { labels: { color: '#F1F5F9' } } },
      },
    });
  }

  function chartHBar(ctx, data) {
    return new Chart(ctx, {
      type: 'bar',
      data: {
        labels: data.top.map((x) => x.codigo),
        datasets: [
          { label: 'Movimientos', data: data.top.map((x) => Number(x.movimientos)), backgroundColor: 'rgba(168,85,247,.65)' },
        ],
      },
      options: {
        indexAxis: 'y',
        scales: {
          x: { ticks: { color: '#F1F5F9' }, grid: { color: 'rgba(241,245,249,.06)' } },
          y: { ticks: { color: '#F1F5F9' }, grid: { color: 'rgba(241,245,249,.06)' } },
        },
        plugins: { legend: { labels: { color: '#F1F5F9' } } },
      },
    });
  }

  load()
    .then((data) => {
      const d = document.getElementById('chartDonut');
      const b = document.getElementById('chartBar');
      const h = document.getElementById('chartHBar');
      const donutEmpty = document.getElementById('chartDonutEmpty');
      const hbarEmpty = document.getElementById('chartHBarEmpty');
      if (d && data.stockCat && data.stockCat.length) {
        chartDonut(d, data);
      } else if (d && donutEmpty) {
        d.hidden = true;
        donutEmpty.hidden = false;
      }
      if (b) chartBar(b, data);
      if (h && data.top && data.top.length) {
        chartHBar(h, data);
      } else if (h && hbarEmpty) {
        h.hidden = true;
        hbarEmpty.hidden = false;
      }
    })
    .catch((e) => console.error(e));
})();

