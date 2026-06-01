from django.shortcuts import render

from inventory.middleware import login_required_warehouse
from inventory.services.dashboard import (
    get_dashboard_summary,
    get_low_stock_products,
    get_movement_stats_by_type,
    get_pending_alerts,
    get_recent_movements,
)


@login_required_warehouse
def dashboard_view(request):
    return render(
        request,
        'inventory/dashboard.html',
        {
            'title': 'Dashboard',
            'summary': get_dashboard_summary(),
            'alertas_pendientes': len(get_pending_alerts(100)),
            'movimientos': get_recent_movements(8),
            'stock_bajo': get_low_stock_products(10),
            'stats_tipo': get_movement_stats_by_type()[:6],
        },
    )
