"""
Modelos no gestionados: apuntan a las tablas creadas por database/init.sql (Node).
Django NO modifica el esquema (managed=False).
"""
from django.db import models


class Rol(models.Model):
    nombre = models.CharField(max_length=80, unique=True)
    descripcion = models.TextField(blank=True, null=True)
    created_at = models.DateTimeField()

    class Meta:
        managed = False
        db_table = 'roles'


class Usuario(models.Model):
    nombre = models.CharField(max_length=150)
    email = models.CharField(max_length=180, unique=True)
    password_hash = models.CharField(max_length=255)
    rol = models.ForeignKey(Rol, on_delete=models.DO_NOTHING, db_column='rol_id')
    activo = models.BooleanField(default=True)
    avatar = models.CharField(max_length=255, blank=True, null=True)
    reset_token = models.CharField(max_length=255, blank=True, null=True)
    reset_token_expiry = models.DateTimeField(blank=True, null=True)
    created_at = models.DateTimeField()
    updated_at = models.DateTimeField()

    class Meta:
        managed = False
        db_table = 'usuarios'

    @property
    def is_admin(self):
        return self.rol.nombre == 'administrador'


class Categoria(models.Model):
    nombre = models.CharField(max_length=120, unique=True)
    descripcion = models.TextField(blank=True, null=True)
    activo = models.BooleanField(default=True)
    created_at = models.DateTimeField()

    class Meta:
        managed = False
        db_table = 'categorias'


class Ubicacion(models.Model):
    nombre = models.CharField(max_length=120)
    descripcion = models.TextField(blank=True, null=True)
    zona = models.CharField(max_length=80, blank=True, null=True)
    activo = models.BooleanField(default=True)
    created_at = models.DateTimeField()

    class Meta:
        managed = False
        db_table = 'ubicaciones'


class Producto(models.Model):
    codigo = models.CharField(max_length=80, unique=True)
    nombre = models.CharField(max_length=200)
    descripcion = models.TextField(blank=True, null=True)
    categoria = models.ForeignKey(Categoria, on_delete=models.DO_NOTHING, db_column='categoria_id')
    precio_compra = models.DecimalField(max_digits=14, decimal_places=2, default=0)
    precio_venta = models.DecimalField(max_digits=14, decimal_places=2, default=0)
    unidad_medida = models.CharField(max_length=30, default='UND')
    stock_actual = models.IntegerField(default=0)
    stock_minimo = models.IntegerField(default=0)
    ubicacion = models.ForeignKey(
        Ubicacion, on_delete=models.DO_NOTHING, db_column='ubicacion_id', blank=True, null=True
    )
    activo = models.BooleanField(default=True)
    created_at = models.DateTimeField()
    updated_at = models.DateTimeField()

    class Meta:
        managed = False
        db_table = 'productos'

    @property
    def stock_bajo(self):
        return self.stock_actual <= self.stock_minimo


class Alerta(models.Model):
    producto = models.ForeignKey(Producto, on_delete=models.DO_NOTHING, db_column='producto_id')
    tipo = models.CharField(max_length=50)
    mensaje = models.TextField()
    atendida = models.BooleanField(default=False)
    created_at = models.DateTimeField()

    class Meta:
        managed = False
        db_table = 'alertas'


class TipoMovimiento(models.Model):
    nombre = models.CharField(max_length=120, unique=True)
    tipo = models.CharField(max_length=20)

    class Meta:
        managed = False
        db_table = 'tipos_movimiento'


class Proveedor(models.Model):
    nombre = models.CharField(max_length=200)
    ruc_nit = models.CharField(max_length=50, blank=True, null=True)
    telefono = models.CharField(max_length=40, blank=True, null=True)
    email = models.CharField(max_length=180, blank=True, null=True)
    direccion = models.TextField(blank=True, null=True)
    activo = models.BooleanField(default=True)
    created_at = models.DateTimeField()
    updated_at = models.DateTimeField()

    class Meta:
        managed = False
        db_table = 'proveedores'


class Cliente(models.Model):
    nombre = models.CharField(max_length=200)
    identificacion = models.CharField(max_length=50, blank=True, null=True)
    email = models.CharField(max_length=180, blank=True, null=True)
    telefono = models.CharField(max_length=40, blank=True, null=True)
    direccion = models.TextField(blank=True, null=True)
    puntos_fidelizacion = models.IntegerField(default=0)
    nivel_fidelidad = models.CharField(max_length=40, default='Bronce')
    activo = models.BooleanField(default=True)
    created_at = models.DateTimeField()
    updated_at = models.DateTimeField()

    class Meta:
        managed = False
        db_table = 'clientes'


class Movimiento(models.Model):
    producto = models.ForeignKey(Producto, on_delete=models.DO_NOTHING, db_column='producto_id')
    tipo_movimiento = models.ForeignKey(
        TipoMovimiento, on_delete=models.DO_NOTHING, db_column='tipo_movimiento_id'
    )
    cantidad = models.IntegerField()
    stock_anterior = models.IntegerField()
    stock_nuevo = models.IntegerField()
    usuario = models.ForeignKey(Usuario, on_delete=models.DO_NOTHING, db_column='usuario_id')
    observaciones = models.TextField(blank=True, null=True)
    fecha = models.DateField()
    created_at = models.DateTimeField()

    class Meta:
        managed = False
        db_table = 'movimientos'
