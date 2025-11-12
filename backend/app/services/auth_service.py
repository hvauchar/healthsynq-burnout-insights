from __future__ import annotations

from dataclasses import dataclass
from hashlib import sha256
from secrets import token_urlsafe
from typing import Dict, Optional


def _hash_password(password: str) -> str:
    return sha256(password.encode("utf-8")).hexdigest()


@dataclass(frozen=True)
class AccountRecord:
    employee_id: str
    password_hash: str


class AuthService:
    def __init__(self) -> None:
        self._accounts: Dict[str, AccountRecord] = {
            "alex": AccountRecord(employee_id="alex-chen", password_hash=_hash_password("alex123")),
            "jordan": AccountRecord(employee_id="jordan-smith", password_hash=_hash_password("jordan123")),
            "priya": AccountRecord(employee_id="priya-patel", password_hash=_hash_password("priya123")),
        }
        self._sessions: Dict[str, str] = {}

    def authenticate(self, username: str, password: str) -> Optional[tuple[str, str]]:
        account = self._accounts.get(username.lower())
        if not account:
            return None
        if account.password_hash != _hash_password(password):
            return None
        token = token_urlsafe(32)
        self._sessions[token] = account.employee_id
        return token, account.employee_id

    def validate(self, token: str) -> Optional[str]:
        return self._sessions.get(token)

    def revoke(self, token: str) -> None:
        self._sessions.pop(token, None)

    def set_account(self, username: str, password: str, employee_id: str) -> None:
        self._accounts[username.lower()] = AccountRecord(
            employee_id=employee_id,
            password_hash=_hash_password(password),
        )

