
import secrets

from html import escape

from fastapi.responses import HTMLResponse


def render_recovery_page(
    heading: str,
    message: str,
    show_form: bool = False,
    status_code: int = 200,
):

    nonce = secrets.token_urlsafe(24)

    form = """
        <form id="reset-form">

            <label for="password">
                New Password
            </label>

            <input
                id="password"
                type="password"
                autocomplete="new-password"
                required
                maxlength="128"
            >

            <label for="confirm-password">
                Confirm Password
            </label>

            <input
                id="confirm-password"
                type="password"
                autocomplete="new-password"
                required
                maxlength="128"
            >

            <p class="requirements">
                At least 8 characters, uppercase and
                lowercase letters, a number, and a
                special character.
            </p>

            <button id="submit-button" type="submit">
                Reset Password
            </button>

        </form>

        <p id="result" role="status"></p>
    """ if show_form else ""

    page = """
    <!DOCTYPE html>
    <html lang="en">

    <head>

        <meta charset="UTF-8">

        <meta name="viewport"
              content="width=device-width,
                       initial-scale=1.0">

        <title>MLM Password Recovery</title>

        <style>

            * {
                box-sizing: border-box;
            }

            body {
                font-family: Arial, sans-serif;
                background: #f5f5f5;
                padding: 40px 16px;
                color: #222;
            }

            .container {
                max-width: 520px;
                margin: auto;
                padding: 30px;
                background: white;
                border-radius: 10px;
                box-shadow: 0 2px 12px #00000010;
            }

            h2 {
                font-size: 22px;
            }

            label {
                display: block;
                margin-top: 18px;
                margin-bottom: 8px;
                font-weight: bold;
            }

            input {
                width: 100%;
                padding: 12px;
                border: 1px solid #ccc;
                border-radius: 6px;
                font-size: 15px;
            }

            button {
                width: 100%;
                padding: 14px;
                border: none;
                border-radius: 6px;
                background: #b91c1c;
                color: white;
                font-size: 16px;
                cursor: pointer;
            }

            button:disabled {
                opacity: 0.6;
                cursor: default;
            }

            .requirements {
                font-size: 13px;
                color: #666;
                line-height: 1.5;
            }

            .error {
                color: #b91c1c;
            }

            .success {
                color: #166534;
            }

        </style>

    </head>

    <body>

        <div class="container">

            <h2>
                MLM Franchisee Management System
            </h2>

            <hr>

            <h3>__HEADING__</h3>

            <p>__MESSAGE__</p>

            __FORM__

        </div>

        <script nonce="__NONCE__">

            let code = new URLSearchParams(
                window.location.search
            ).get("code");

            // Remove recovery code from the address bar.

            window.history.replaceState(
                null,
                "",
                window.location.pathname
            );

            const form = document.getElementById(
                "reset-form"
            );

            const result = document.getElementById(
                "result"
            );

            const button = document.getElementById(
                "submit-button"
            );

            if (form && code) {

                form.addEventListener(
                    "submit",
                    async function(event) {

                        event.preventDefault();

                        button.disabled = true;

                        result.className = "";

                        result.textContent = "Processing...";

                        try {

                            const response = await fetch(
                                "/api/v1/auth/reset-password",

                                {
                                    method: "POST",

                                    credentials: "same-origin",

                                    headers: {
                                        "Content-Type":
                                            "application/json"
                                    },

                                    body: JSON.stringify({

                                        code: code,

                                        password:
                                            document.getElementById(
                                                "password"
                                            ).value,

                                        confirm_password:
                                            document.getElementById(
                                                "confirm-password"
                                            ).value

                                    })
                                }
                            );

                            const data = await response.json();

                            if (!response.ok) {

                                result.className = "error";

                                result.textContent =
                                    data.detail?.message
                                    || "Password reset failed.";

                                if (response.status !== 422) {

                                    form.hidden = true;

                                    form.reset();

                                    code = null;

                                }

                                return;
                            }

                            result.className = "success";

                            result.textContent = data.message;

                            form.reset();

                            form.hidden = true;

                            code = null;

                            if (!data.provider_revoked) {

                                result.textContent +=
                                    " Provider sign-out was "
                                    + "not fully confirmed.";

                            }

                        } catch (error) {

                            result.className = "error";

                            result.textContent =
                                "Unable to confirm password reset. "
                                + "Please contact your administrator.";

                            form.reset();

                            form.hidden = true;

                            code = null;

                        } finally {

                            button.disabled = false;

                        }
                    }
                );
            }

        </script>

    </body>

    </html>
    """

    page = (
        page.replace("__HEADING__", escape(heading))
        .replace("__MESSAGE__", escape(message))
        .replace("__FORM__", form)
        .replace("__NONCE__", nonce)
    )

    return HTMLResponse(

        content=page,

        status_code=status_code,

        headers={
            "Cache-Control": "no-store",

            "Referrer-Policy": "no-referrer",

            "X-Content-Type-Options": "nosniff",

            "Content-Security-Policy": (
                "default-src 'none'; "
                f"script-src 'nonce-{nonce}'; "
                "style-src 'unsafe-inline'; "
                "connect-src 'self'; "
                "frame-ancestors 'none'; "
                "base-uri 'none'; "
                "form-action 'none'"
            ),
        },
    )
