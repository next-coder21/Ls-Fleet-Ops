from functools import lru_cache
from hashlib import sha256
from secrets import token_urlsafe

from argon2 import PasswordHasher
from argon2.exceptions import VerifyMismatchError

hasher = PasswordHasher(memory_cost=19456, time_cost=2, parallelism=1)


@lru_cache
def dummy_hash() -> str:
    return hasher.hash(token_urlsafe(32))


def verify_password(password: str, stored_hash: str) -> bool:
    try:
        return hasher.verify(stored_hash, password)
    except VerifyMismatchError:
        return False


def digest(token: str) -> str:
    return sha256(token.encode()).hexdigest()
