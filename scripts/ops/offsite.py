#!/usr/bin/python3
"""Копии RELIQUA. Только шифротекст и контрольные суммы в выделенном префиксе."""
import hashlib
import pathlib
import re
import sys
import boto3
from botocore.config import Config
from botocore.exceptions import ClientError
from botocore import UNSIGNED

root = pathlib.Path("/opt/reliqua")
credentials = root / "s3.credentials"
if credentials.stat().st_mode & 0o077:
    sys.exit("Проверьте права ключа S3")
access, secret = credentials.read_text().splitlines()
bucket = (root / "s3.bucket").read_text().strip()
endpoint = "https://s3.regru.cloud"
prefix = "nightly/"
if not re.fullmatch("reliqua-archive-[a-z0-9]+", bucket):
    sys.exit("Проверьте имя выделенного бакета")
client = boto3.client("s3", region_name="ru-1", endpoint_url=endpoint,
                      aws_access_key_id=access, aws_secret_access_key=secret,
                      config=Config(signature_version="s3v4", s3={"addressing_style": "path"},
                                    retries={"mode": "standard", "max_attempts": 4}))
rule = {"ID": "reliqua-14-days", "Status": "Enabled", "Filter": {"Prefix": prefix},
        "Expiration": {"Days": 14}}
verify_only = sys.argv[1:] == ["--verify-latest"]
if verify_only:
    tag = (root / "last-offsite").read_text().strip()
else:
    tag, = sys.argv[1:]
if not verify_only and tag == "--init":
    if client.list_objects_v2(Bucket=bucket, MaxKeys=1).get("Contents"):
        sys.exit("Инициализация разрешена только в пустом бакете")
    try:
        client.get_bucket_lifecycle_configuration(Bucket=bucket)
    except ClientError as error:
        if error.response["Error"]["Code"] != "NoSuchLifecycleConfiguration":
            raise
        client.put_bucket_lifecycle_configuration(Bucket=bucket, LifecycleConfiguration={"Rules": [rule]})
    else:
        sys.exit("Правила хранения уже существуют")
elif not re.fullmatch(r"\d{4}-\d\d-\d\d-\d{6}", tag):
    sys.exit("Нужна метка UTC")
rules = client.get_bucket_lifecycle_configuration(Bucket=bucket)["Rules"]
if not any(r.get("Status") == "Enabled" and r.get("Expiration", {}).get("Days") == 14
           and r.get("Filter", {}).get("Prefix", r.get("Prefix")) == prefix for r in rules):
    sys.exit("Проверьте срок хранения S3")
if any(g["Grantee"]["Type"] != "CanonicalUser" for g in client.get_bucket_acl(Bucket=bucket)["Grants"]):
    sys.exit("Небезопасный ACL")
if tag == "--init":
    print("S3 private ACL, expiration 14 days")
    sys.exit(0)

def checksum(stream):
    digest = hashlib.sha256()
    for chunk in iter(lambda: stream.read(1024 * 1024), b""):
        digest.update(chunk)
    return digest.hexdigest()

public = boto3.client("s3", region_name="ru-1", endpoint_url=endpoint,
                      config=Config(signature_version=UNSIGNED, s3={"addressing_style": "path"}))
for suffix in ("roles.age", "db.age", "files.age", "sha256"):
    name = f"{tag}.{suffix}"
    path = root / "backups" / name
    target = {"Bucket": bucket, "Key": prefix + name}
    with path.open("rb") as stream:
        local = checksum(stream)
        if not verify_only:
            stream.seek(0)
            client.put_object(**target, Body=stream, ContentType="application/octet-stream")
    try:
        public.head_object(**target)
    except ClientError as error:
        if error.response["ResponseMetadata"]["HTTPStatusCode"] not in (403, 404):
            raise
    else:
        sys.exit("Обнаружен анонимный доступ")
    data = client.get_object(**target)["Body"]
    try:
        if checksum(data) != local:
            sys.exit("Контрольная сумма объекта не совпадает")
    finally:
        data.close()
    print(f"S3 {suffix} {path.stat().st_size} bytes, verified")
if not verify_only:
    (root / "last-offsite").write_text(tag + "\n")
