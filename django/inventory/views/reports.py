from django.http import HttpResponse
from django.shortcuts import render

from inventory.middleware import login_required_warehouse
from inventory.services.reports import inventory_csv, loyalty_csv, low_stock_count, movements_csv


@login_required_warehouse
def reports_index_view(request):
    return render(
        request,
        'inventory/reports_index.html',
        {
            'title': 'Reportes',
            'low_stock': low_stock_count(),
        },
    )


@login_required_warehouse
def report_inventory_csv(request):
    content = inventory_csv()
    response = HttpResponse(content, content_type='text/csv; charset=utf-8')
    response['Content-Disposition'] = 'attachment; filename="inventario.csv"'
    return response


@login_required_warehouse
def report_movements_csv(request):
    days = request.GET.get('days', '30')
    try:
        days_int = int(days)
    except ValueError:
        days_int = 30
    content = movements_csv(days=days_int)
    response = HttpResponse(content, content_type='text/csv; charset=utf-8')
    response['Content-Disposition'] = 'attachment; filename="movimientos.csv"'
    return response


@login_required_warehouse
def report_loyalty_csv(request):
    content = loyalty_csv()
    response = HttpResponse(content, content_type='text/csv; charset=utf-8')
    response['Content-Disposition'] = 'attachment; filename="fidelizacion.csv"'
    return response
