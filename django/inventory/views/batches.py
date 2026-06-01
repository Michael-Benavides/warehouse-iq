from django.shortcuts import render

from inventory.middleware import login_required_warehouse
from inventory.services.stock import lotes_proximos_vencer, resumen_lotes_por_producto


@login_required_warehouse
def batches_list_view(request):
    dias = request.GET.get('dias', '30')
    try:
        dias_int = max(1, min(365, int(dias)))
    except ValueError:
        dias_int = 30
    return render(
        request,
        'inventory/batches_list.html',
        {
            'title': 'Lotes',
            'resumen': resumen_lotes_por_producto()[:50],
            'proximos': lotes_proximos_vencer(dias_int),
            'dias': dias_int,
        },
    )
