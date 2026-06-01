from django.shortcuts import render

from inventory.middleware import login_required_warehouse
from inventory.models import Cliente, ReglaFidelizacion


@login_required_warehouse
def loyalty_list_view(request):
    clientes = Cliente.objects.filter(activo=True).order_by('-puntos_fidelizacion')[:100]
    reglas = ReglaFidelizacion.objects.filter(activo=True)
    return render(
        request,
        'inventory/loyalty_list.html',
        {
            'title': 'Fidelización',
            'clientes': clientes,
            'reglas': reglas,
        },
    )
