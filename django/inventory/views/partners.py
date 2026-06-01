from django.db.models import Q
from django.shortcuts import render

from inventory.middleware import login_required_warehouse
from inventory.models import Cliente, Proveedor


@login_required_warehouse
def suppliers_list_view(request):
    q = request.GET.get('q', '').strip()
    qs = Proveedor.objects.all()
    if q:
        qs = qs.filter(Q(nombre__icontains=q) | Q(ruc_nit__icontains=q))
    if not request.warehouse_user.is_admin:
        qs = qs.filter(activo=True)
    proveedores = qs.order_by('nombre')[:200]
    return render(
        request,
        'inventory/suppliers_list.html',
        {'title': 'Proveedores', 'proveedores': proveedores, 'q': q},
    )


@login_required_warehouse
def clients_list_view(request):
    q = request.GET.get('q', '').strip()
    qs = Cliente.objects.all()
    if q:
        qs = qs.filter(Q(nombre__icontains=q) | Q(identificacion__icontains=q))
    if not request.warehouse_user.is_admin:
        qs = qs.filter(activo=True)
    clientes = qs.order_by('nombre')[:200]
    return render(
        request,
        'inventory/clients_list.html',
        {'title': 'Clientes', 'clientes': clientes, 'q': q},
    )
