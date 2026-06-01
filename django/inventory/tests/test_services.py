from django.test import SimpleTestCase

from inventory.services.reports import build_csv, inventory_rows


class ReportsServiceTests(SimpleTestCase):
    def test_build_csv_header(self):
        rows = [{'a': '1', 'b': '2'}]
        csv_text = build_csv(['a', 'b'], rows)
        self.assertIn('a,b', csv_text.replace('\r\n', '\n').split('\n')[0])

    def test_inventory_rows_is_generator(self):
        gen = inventory_rows()
        self.assertTrue(hasattr(gen, '__iter__'))


class StockEstadoTests(SimpleTestCase):
    def test_stock_estado_labels(self):
        from inventory.models import Producto

        p = Producto(stock_actual=3, stock_minimo=10)
        self.assertEqual(p.stock_estado, 'bajo')
        p.stock_actual = 12
        p.stock_minimo = 10
        self.assertEqual(p.stock_estado, 'medio')
        p.stock_actual = 20
        self.assertEqual(p.stock_estado, 'ok')
