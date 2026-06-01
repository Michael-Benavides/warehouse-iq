from .auth import login_view, logout_view
from .catalog import product_detail_view, products_list_view
from .chatbot import chatbot_api_view, chatbot_page_view
from .dashboard import dashboard_view
from .movements import movements_list_view
from .partners import clients_list_view, suppliers_list_view
from .places import locations_list_view
from .reports import (
    report_inventory_csv,
    report_loyalty_csv,
    report_movements_csv,
    reports_index_view,
)
from .alerts import alert_mark_read_view, alerts_list_view
from .loyalty import loyalty_list_view
from .batches import batches_list_view

__all__ = [
    'login_view',
    'logout_view',
    'dashboard_view',
    'products_list_view',
    'product_detail_view',
    'movements_list_view',
    'suppliers_list_view',
    'clients_list_view',
    'locations_list_view',
    'alerts_list_view',
    'alert_mark_read_view',
    'loyalty_list_view',
    'batches_list_view',
    'reports_index_view',
    'report_inventory_csv',
    'report_movements_csv',
    'report_loyalty_csv',
    'chatbot_page_view',
    'chatbot_api_view',
]
