from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import exception_handler


def api_exception_handler(exc, context):
    """Wrap DRF errors into a predictable shape for the frontend.

    Every error response becomes:
        {"detail": "...", "errors": {...}}
    """

    response = exception_handler(exc, context)
    if response is None:
        # Non-DRF exception (500): return a normalized body instead of a
        # raw technical error page, and never leak internals.
        return Response(
            {
                "detail": "Serverda kutilmagan xatolik yuz berdi.",
                "errors": {},
            },
            status=status.HTTP_500_INTERNAL_SERVER_ERROR,
        )

    data = response.data
    if isinstance(data, dict):
        if "detail" in data:
            detail = str(data["detail"])
            errors = {key: value for key, value in data.items() if key != "detail"}
        else:
            detail = "Kiritilgan ma'lumotlarda xatolik bor."
            errors = data
    elif isinstance(data, list):
        detail = str(data[0]) if data else "So'rovni bajarishda xatolik yuz berdi."
        errors = {"non_field_errors": data}
    else:
        detail = str(data)
        errors = {}

    response.data = {"detail": detail, "errors": errors}
    return response
