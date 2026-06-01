"""Verifica conexión a PostgreSQL y tablas principales."""
from django.core.management.base import BaseCommand
from django.db import connection

from inventory.models import Cliente, Movimiento, Producto, Proveedor


class Command(BaseCommand):
    help = 'Comprueba conexión y conteos básicos de tablas'

    def handle(self, *args, **options):
        with connection.cursor() as cur:
            cur.execute('SELECT version()')
            version = cur.fetchone()[0]
        self.stdout.write(f'PostgreSQL: {version[:60]}...')
        self.stdout.write(f'Productos activos: {Producto.objects.filter(activo=True).count()}')
        self.stdout.write(f'Movimientos: {Movimiento.objects.count()}')
        self.stdout.write(f'Proveedores: {Proveedor.objects.count()}')
        self.stdout.write(f'Clientes: {Cliente.objects.count()}')
        self.stdout.write(self.style.SUCCESS('Conexión OK'))
