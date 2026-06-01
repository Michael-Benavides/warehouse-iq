from django.contrib import admin

from .models import (
    Alerta,
    Categoria,
    Cliente,
    Configuracion,
    Lote,
    Movimiento,
    Producto,
    Proveedor,
    TipoMovimiento,
    Ubicacion,
    Usuario,
)


@admin.register(Producto)
class ProductoAdmin(admin.ModelAdmin):
    list_display = ('codigo', 'nombre', 'stock_actual', 'stock_minimo', 'activo')
    search_fields = ('codigo', 'nombre')
    list_filter = ('activo', 'categoria')


@admin.register(Movimiento)
class MovimientoAdmin(admin.ModelAdmin):
    list_display = ('fecha', 'producto', 'tipo_movimiento', 'cantidad', 'usuario')
    list_filter = ('fecha', 'tipo_movimiento')
    search_fields = ('producto__nombre', 'producto__codigo')


@admin.register(Proveedor)
class ProveedorAdmin(admin.ModelAdmin):
    list_display = ('nombre', 'ruc_nit', 'activo')
    search_fields = ('nombre', 'ruc_nit')


@admin.register(Cliente)
class ClienteAdmin(admin.ModelAdmin):
    list_display = ('nombre', 'nivel_fidelidad', 'puntos_fidelizacion', 'activo')
    search_fields = ('nombre', 'identificacion')


@admin.register(Alerta)
class AlertaAdmin(admin.ModelAdmin):
    list_display = ('producto', 'tipo', 'atendida', 'created_at')
    list_filter = ('atendida', 'tipo')


admin.site.register(Categoria)
admin.site.register(Ubicacion)
admin.site.register(Lote)
admin.site.register(TipoMovimiento)
admin.site.register(Configuracion)
admin.site.register(Usuario)
