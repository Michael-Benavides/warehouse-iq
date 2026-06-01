from django.shortcuts import get_object_or_404, redirect, render

from inventory.middleware import login_required_warehouse
from inventory.models import Alerta
from inventory.services.dashboard import get_pending_alerts


@login_required_warehouse
def alerts_list_view(request):
    solo_pendientes = request.GET.get('pendientes', '1') != '0'
    qs = Alerta.objects.select_related('producto').order_by('-created_at')
    if solo_pendientes:
        qs = qs.filter(atendida=False)
    alertas = qs[:100]
    return render(
        request,
        'inventory/alerts_list.html',
        {
            'title': 'Alertas',
            'alertas': alertas,
            'solo_pendientes': solo_pendientes,
        },
    )


@login_required_warehouse
def alert_mark_read_view(request, pk):
    alerta = get_object_or_404(Alerta, pk=pk)
    if request.method == 'POST':
        alerta.atendida = True
        alerta.save(update_fields=['atendida'])
    return redirect('alerts')
