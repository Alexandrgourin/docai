class DocAIError(Exception):
    """Base exception for DocAI."""

    def __init__(self, message: str = "An error occurred"):
        self.message = message
        super().__init__(self.message)


class NotFoundError(DocAIError):
    def __init__(self, entity: str = "Resource", entity_id: str = ""):
        super().__init__(f"{entity} not found: {entity_id}")


class AlreadyExistsError(DocAIError):
    def __init__(self, entity: str = "Resource", field: str = ""):
        super().__init__(f"{entity} already exists: {field}")


class PermissionDeniedError(DocAIError):
    def __init__(self, message: str = "Permission denied"):
        super().__init__(message)


class ValidationError(DocAIError):
    def __init__(self, message: str = "Validation error"):
        super().__init__(message)


class StorageError(DocAIError):
    def __init__(self, message: str = "Storage operation failed"):
        super().__init__(message)


class LLMError(DocAIError):
    def __init__(self, message: str = "LLM request failed"):
        super().__init__(message)
