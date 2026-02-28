from app.core.security import (
    create_access_token,
    create_refresh_token,
    decode_token,
    hash_password,
    verify_password,
)


def test_password_hashing():
    password = "test_password_123"
    hashed = hash_password(password)
    assert hashed != password
    assert verify_password(password, hashed)
    assert not verify_password("wrong_password", hashed)


def test_access_token():
    token = create_access_token(
        user_id="user-1",
        organization_id="org-1",
        role="admin",
    )
    payload = decode_token(token)
    assert payload["sub"] == "user-1"
    assert payload["org"] == "org-1"
    assert payload["role"] == "admin"
    assert payload["type"] == "access"


def test_refresh_token():
    token = create_refresh_token(
        user_id="user-1",
        organization_id="org-1",
    )
    payload = decode_token(token)
    assert payload["sub"] == "user-1"
    assert payload["type"] == "refresh"
