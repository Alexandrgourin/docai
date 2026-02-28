import hashlib
import uuid

import boto3
from botocore.config import Config

from app.core.config import settings
from app.core.exceptions import StorageError


class StorageService:
    def __init__(self):
        self._client = boto3.client(
            "s3",
            endpoint_url=settings.s3_endpoint_url,
            aws_access_key_id=settings.s3_access_key,
            aws_secret_access_key=settings.s3_secret_key,
            region_name=settings.s3_region,
            config=Config(signature_version="s3v4"),
        )
        self._bucket = settings.s3_bucket_name

    def _ensure_bucket(self):
        try:
            self._client.head_bucket(Bucket=self._bucket)
        except Exception:
            self._client.create_bucket(Bucket=self._bucket)

    def upload_file(self, file_content: bytes, file_name: str, organization_id: str) -> tuple[str, str]:
        """Upload file to S3. Returns (file_path, sha256)."""
        self._ensure_bucket()

        file_ext = file_name.rsplit(".", 1)[-1] if "." in file_name else ""
        file_path = f"{organization_id}/{uuid.uuid4()}.{file_ext}"

        sha256 = hashlib.sha256(file_content).hexdigest()

        try:
            self._client.put_object(
                Bucket=self._bucket,
                Key=file_path,
                Body=file_content,
            )
        except Exception as e:
            raise StorageError(f"Failed to upload file: {e}") from e

        return file_path, sha256

    def download_file(self, file_path: str) -> bytes:
        """Download file from S3."""
        try:
            response = self._client.get_object(Bucket=self._bucket, Key=file_path)
            return response["Body"].read()
        except Exception as e:
            raise StorageError(f"Failed to download file: {e}") from e

    def delete_file(self, file_path: str) -> None:
        """Delete file from S3."""
        try:
            self._client.delete_object(Bucket=self._bucket, Key=file_path)
        except Exception as e:
            raise StorageError(f"Failed to delete file: {e}") from e

    def get_presigned_url(self, file_path: str, expires_in: int = 3600) -> str:
        """Generate a presigned URL for file download."""
        try:
            return self._client.generate_presigned_url(
                "get_object",
                Params={"Bucket": self._bucket, "Key": file_path},
                ExpiresIn=expires_in,
            )
        except Exception as e:
            raise StorageError(f"Failed to generate presigned URL: {e}") from e
