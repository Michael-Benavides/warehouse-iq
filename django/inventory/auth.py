import bcrypt

from .models import Usuario


def verify_password(plain: str, password_hash: str) -> bool:
    if not plain or not password_hash:
        return False
    try:
        return bcrypt.checkpw(plain.encode('utf-8'), password_hash.encode('utf-8'))
    except ValueError:
        return False


def authenticate_user(email: str, password: str):
    try:
        user = Usuario.objects.select_related('rol').get(email__iexact=email.strip())
    except Usuario.DoesNotExist:
        return None
    if not user.activo:
        return None
    if not verify_password(password, user.password_hash):
        return None
    return user
