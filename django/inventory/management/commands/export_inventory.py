"""
Exporta inventario a CSV en la carpeta exports/ (relativa a django/).
  py manage.py export_inventory
"""
from pathlib import Path

from django.core.management.base import BaseCommand

from inventory.services.reports import inventory_csv


class Command(BaseCommand):
    help = 'Exporta reporte de inventario a CSV'

    def add_arguments(self, parser):
        parser.add_argument(
            '--output',
            type=str,
            default='exports/inventario.csv',
            help='Ruta del archivo de salida',
        )

    def handle(self, *args, **options):
        out = Path(options['output'])
        if not out.is_absolute():
            out = Path(__file__).resolve().parents[3] / out
        out.parent.mkdir(parents=True, exist_ok=True)
        content = inventory_csv()
        out.write_text(content, encoding='utf-8')
        self.stdout.write(self.style.SUCCESS(f'Exportado: {out}'))
