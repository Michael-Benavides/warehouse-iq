"""
Comando Django: resumen de inventario en consola.
  py manage.py warehouse_stats
"""
from django.core.management.base import BaseCommand
from django.db.models import Count, F, Q, Sum

from inventory.models import Alerta, Movimiento, Producto


class Command(BaseCommand):
    help = 'Muestra KPI del inventario (dashboard) en la terminal'

    def handle(self, *args, **options):
        summary = Producto.objects.filter(activo=True).aggregate(
            productos_activos=Count('id'),
            productos_stock_bajo=Count('id', filter=Q(stock_actual__lte=F('stock_minimo'))),
            unidades_totales=Sum('stock_actual'),
        )
        alertas = Alerta.objects.filter(atendida=False).count()
        movs = Movimiento.objects.count()

        self.stdout.write(self.style.SUCCESS('=== WarehouseIQ — Resumen ==='))
        self.stdout.write(f"Productos activos:      {summary['productos_activos'] or 0}")
        self.stdout.write(f"Productos stock bajo:   {summary['productos_stock_bajo'] or 0}")
        self.stdout.write(f"Unidades totales:       {summary['unidades_totales'] or 0}")
        self.stdout.write(f"Alertas pendientes:     {alertas}")
        self.stdout.write(f"Movimientos registrados:{movs}")
