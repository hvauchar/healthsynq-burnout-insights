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
    role: str = "employee"


class AuthService:
    def __init__(self) -> None:
        self._accounts: Dict[str, AccountRecord] = {
            "alex": AccountRecord(
                employee_id="alex-chen",
                password_hash=_hash_password("alex123"),
                role="manager",
            ),
            "jordan": AccountRecord(
                employee_id="jordan-smith",
                password_hash=_hash_password("jordan123"),
                role="employee",
            ),
            "priya": AccountRecord(
                employee_id="priya-patel",
                password_hash=_hash_password("priya123"),
                role="employee",
            ),
        }
        self._sessions: Dict[str, str] = {}
        self._session_roles: Dict[str, str] = {}

    def authenticate(self, username: str, password: str) -> Optional[tuple[str, str, str]]:
        account = self._accounts.get(username.lower())
        if not account:
            return None
        if account.password_hash != _hash_password(password):
            return None
        token = token_urlsafe(32)
        self._sessions[token] = account.employee_id
        self._session_roles[token] = account.role
        return token, account.employee_id, account.role

    def validate(self, token: str) -> Optional[str]:
        return self._sessions.get(token)

    def revoke(self, token: str) -> None:
        self._sessions.pop(token, None)
        self._session_roles.pop(token, None)

    def set_account(self, username: str, password: str, employee_id: str, *, role: str = "employee") -> None:
        self._accounts[username.lower()] = AccountRecord(
            employee_id=employee_id,
            password_hash=_hash_password(password),
            role=role,
        )

