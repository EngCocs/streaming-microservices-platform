class ServiceError(Exception):
    """Base exception for controlled service errors."""

    grpc_status_code = None

    def __init__(self, message: str):
        super().__init__(message)
        self.message = message


class ValidationError(ServiceError):
    pass


class NotFoundError(ServiceError):
    pass


class UnauthenticatedError(ServiceError):
    pass
