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

    def __str__(self):
        return self.nombre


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

    def __str__(self):
        return self.nombre


class Categoria(models.Model):
    nombre = models.CharField(max_length=120, unique=True)
    descripcion = models.TextField(blank=True, null=True)
    activo = models.BooleanField(default=True)
    created_at = models.DateTimeField()

    class Meta:
        managed = False
        db_table = 'categorias'

    def __str__(self):
        return self.nombre


class Ubicacion(models.Model):
    nombre = models.CharField(max_length=120)
    descripcion = models.TextField(blank=True, null=True)
    zona = models.CharField(max_length=80, blank=True, null=True)
    activo = models.BooleanField(default=True)
    created_at = models.DateTimeField()

    class Meta:
        managed = False
        db_table = 'ubicaciones'

    def __str__(self):
        return self.nombre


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

    @property
    def stock_estado(self):
        if self.stock_actual <= self.stock_minimo:
            return 'bajo'
        if self.stock_actual <= self.stock_minimo * 1.5:
            return 'medio'
        return 'ok'

    def __str__(self):
        return f'{self.codigo} — {self.nombre}'


class Lote(models.Model):
    producto = models.ForeignKey(Producto, on_delete=models.DO_NOTHING, db_column='producto_id')
    numero_lote = models.CharField(max_length=120)
    fecha_ingreso = models.DateField()
    fecha_vencimiento = models.DateField(blank=True, null=True)
    cantidad = models.IntegerField(default=0)
    activo = models.BooleanField(default=True)
    created_at = models.DateTimeField()

    class Meta:
        managed = False
        db_table = 'lotes'
        unique_together = (('producto', 'numero_lote'),)

    def __str__(self):
        return self.numero_lote


class Alerta(models.Model):
    producto = models.ForeignKey(Producto, on_delete=models.DO_NOTHING, db_column='producto_id')
    tipo = models.CharField(max_length=50)
    mensaje = models.TextField()
    atendida = models.BooleanField(default=False)
    created_at = models.DateTimeField()

    class Meta:
        managed = False
        db_table = 'alertas'

    def __str__(self):
        return f'{self.tipo}: {self.producto.nombre}'


class TipoMovimiento(models.Model):
    nombre = models.CharField(max_length=120, unique=True)
    tipo = models.CharField(max_length=20)

    class Meta:
        managed = False
        db_table = 'tipos_movimiento'

    def __str__(self):
        return self.nombre

    @property
    def es_entrada(self):
        return self.tipo == 'entrada'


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

    def __str__(self):
        return self.nombre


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

    def __str__(self):
        return self.nombre


class Movimiento(models.Model):
    producto = models.ForeignKey(Producto, on_delete=models.DO_NOTHING, db_column='producto_id')
    lote = models.ForeignKey(
        Lote, on_delete=models.DO_NOTHING, db_column='lote_id', blank=True, null=True
    )
    tipo_movimiento = models.ForeignKey(
        TipoMovimiento, on_delete=models.DO_NOTHING, db_column='tipo_movimiento_id'
    )
    cantidad = models.IntegerField()
    stock_anterior = models.IntegerField()
    stock_nuevo = models.IntegerField()
    proveedor = models.ForeignKey(
        Proveedor, on_delete=models.DO_NOTHING, db_column='proveedor_id', blank=True, null=True
    )
    cliente = models.ForeignKey(
        Cliente, on_delete=models.DO_NOTHING, db_column='cliente_id', blank=True, null=True
    )
    usuario = models.ForeignKey(Usuario, on_delete=models.DO_NOTHING, db_column='usuario_id')
    observaciones = models.TextField(blank=True, null=True)
    fecha = models.DateField()
    created_at = models.DateTimeField()

    class Meta:
        managed = False
        db_table = 'movimientos'
        ordering = ['-created_at']


class ReglaFidelizacion(models.Model):
    nombre = models.CharField(max_length=120)
    puntos_por_unidad = models.DecimalField(max_digits=12, decimal_places=2, default=1)
    nivel_minimo = models.CharField(max_length=40)
    nivel_maximo = models.CharField(max_length=40)
    recompensa = models.CharField(max_length=255, blank=True, null=True)
    activo = models.BooleanField(default=True)

    class Meta:
        managed = False
        db_table = 'reglas_fidelizacion'


class Configuracion(models.Model):
    clave = models.CharField(max_length=120, unique=True)
    valor = models.TextField()
    descripcion = models.TextField(blank=True, null=True)
    updated_at = models.DateTimeField()

    class Meta:
        managed = False
        db_table = 'configuracion'

    def __str__(self):
        return self.clave


class Auditoria(models.Model):
    usuario = models.ForeignKey(
        Usuario, on_delete=models.DO_NOTHING, db_column='usuario_id', blank=True, null=True
    )
    accion = models.CharField(max_length=120)
    entidad = models.CharField(max_length=120)
    entidad_id = models.IntegerField(blank=True, null=True)
    datos_anteriores = models.JSONField(blank=True, null=True)
    datos_nuevos = models.JSONField(blank=True, null=True)
    ip = models.CharField(max_length=64, blank=True, null=True)
    created_at = models.DateTimeField()

    class Meta:
        managed = False
        db_table = 'auditoria'
        ordering = ['-created_at']
