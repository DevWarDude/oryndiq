import getpass
import http.cookiejar
import json
import urllib.error
import urllib.request
import uuid

BASE = "http://localhost:3000"


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


cookies = http.cookiejar.CookieJar()

opener = urllib.request.build_opener(
    urllib.request.ProxyHandler({}),
    urllib.request.HTTPCookieProcessor(cookies),
    NoRedirect(),
)


def require(condition, message):
    if not condition:
        raise SystemExit(f"FAIL: {message}")


def request(
    path,
    expected,
    method="GET",
    body=None,
    token=None,
):
    headers = {
        "Accept": "application/json",
    }

    payload = None

    if method != "GET":
        headers["Origin"] = BASE

    if body is not None:
        headers["Content-Type"] = "application/json"
        payload = json.dumps(body).encode("utf-8")

    if token is not None:
        headers["X-CSRF-TOKEN"] = token

    req = urllib.request.Request(
        BASE + path,
        data=payload,
        headers=headers,
        method=method,
    )

    try:
        response = opener.open(req, timeout=20)
    except urllib.error.HTTPError as error:
        response = error
    except urllib.error.URLError:
        raise SystemExit("FAIL: Unable to reach the frontend API.")

    with response:
        status = response.status
        response_headers = response.headers
        data = response.read(1_048_577)

    require(
        status == expected,
        f"{method} {path}: expected {expected}, received {status}",
    )

    require(
        "no-store" in response_headers.get("Cache-Control", "").lower(),
        f"{path}: missing no-store cache policy",
    )

    require(
        len(data) <= 1_048_576,
        "Unexpected response size",
    )

    print(f"PASS: {method} {path} -> {status}")

    return data, response_headers


def read_json(data):
    try:
        return json.loads(data)
    except (ValueError, UnicodeDecodeError):
        raise SystemExit("FAIL: Invalid JSON response")


def get_csrf_token():
    data, _ = request("/api/auth/csrf", 200)
    response = read_json(data)

    require(
        isinstance(response, dict),
        "Invalid CSRF response",
    )

    token = response.get("token")

    require(
        isinstance(token, str) and bool(token),
        "Missing CSRF token",
    )

    return token


def assert_message(data, expected):
    response = read_json(data)

    require(
        isinstance(response, dict)
        and response.get("message") == expected,
        "Unexpected API response message",
    )


def assert_authenticated():
    data, _ = request("/api/auth/me", 200)
    response = read_json(data)

    try:
        uuid.UUID(response["id"])
    except (KeyError, ValueError, TypeError):
        raise SystemExit("FAIL: Invalid authenticated user identifier")


def main():
    print("=== Anonymous access protection ===")

    request("/api/auth/me", 401)
    request("/api/sites", 401)

    print("\n=== Development account ===")

    email = input("Confirmed account email: ").strip()
    password = getpass.getpass("Password: ")

    require(bool(email and password), "Credentials are required")

    print("\n=== Anonymous CSRF token ===")

    anonymous_token = get_csrf_token()

    require(
        any(cookie.name == "Oryndiq.Csrf" for cookie in cookies),
        "Antiforgery cookie not received",
    )

    print("\n=== Login through Next.js proxy ===")

    try:
        data, headers = request(
            "/api/auth/login",
            200,
            method="POST",
            body={
                "email": email,
                "password": password,
            },
            token=anonymous_token,
        )
    finally:
        del password

    assert_message(data, "Login successful.")

    auth_headers = [
        value.lower()
        for value in headers.get_all("Set-Cookie", [])
        if value.startswith("Oryndiq.Auth=")
    ]

    require(bool(auth_headers), "Authentication cookie missing")

    require(
        all("httponly" in value for value in auth_headers),
        "Authentication cookie is not HttpOnly",
    )

    require(
        all("samesite=lax" in value for value in auth_headers),
        "Unexpected authentication cookie SameSite policy",
    )

    print("PASS: Authentication cookie properties")

    print("\n=== Authenticated resource access ===")

    assert_authenticated()

    data, _ = request("/api/sites", 200)
    read_json(data)

    print("\n=== Reject logout without CSRF token ===")

    data, _ = request(
        "/api/auth/logout",
        400,
        method="POST",
    )

    assert_message(data, "Invalid or missing CSRF token.")

    print("\n=== Reject token from anonymous identity ===")

    data, _ = request(
        "/api/auth/logout",
        400,
        method="POST",
        token=anonymous_token,
    )

    assert_message(data, "Invalid or missing CSRF token.")

    assert_authenticated()

    print("\n=== Refresh CSRF token after login ===")

    authenticated_token = get_csrf_token()

    print("\n=== Successful authenticated logout ===")

    data, _ = request(
        "/api/auth/logout",
        200,
        method="POST",
        token=authenticated_token,
    )

    assert_message(data, "Logout successful.")

    print("\n=== Verify session termination ===")

    request("/api/auth/me", 401)
    request("/api/sites", 401)

    print("\n========================================")
    print("AUTHENTICATED INTEGRATION TESTS PASSED")
    print("========================================")


if __name__ == "__main__":
    main()
