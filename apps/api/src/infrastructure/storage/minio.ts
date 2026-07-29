import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadBucketCommand,
  HeadObjectCommand,
  PutObjectCommand,
  S3Client,
  type HeadObjectCommandOutput,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

export type StorageConfig = {
  endpoint: string;
  region: string;
  accessKeyId: string;
  secretAccessKey: string;
  bucket: string;
  forcePathStyle?: boolean;
  signedUrlTtlSeconds: number;
  requestTimeoutMs: number;
};

export type StoredObject = {
  contentLength: number;
  contentType?: string;
  etag?: string;
};

export interface ObjectStorage {
  createPutUrl(input: { key: string; contentType: string; expiresIn?: number }): Promise<string>;
  createGetUrl(input: { key: string; expiresIn?: number }): Promise<string>;
  headObject(key: string): Promise<StoredObject | null>;
  deleteObject(key: string): Promise<void>;
  checkBucket(): Promise<void>;
}

const toStoredObject = (object: HeadObjectCommandOutput): StoredObject => ({
  contentLength: object.ContentLength ?? 0,
  contentType: object.ContentType,
  etag: object.ETag,
});

const isMissingObjectError = (error: unknown) => {
  if (typeof error !== 'object' || error === null) return false;
  const candidate = error as { name?: string; $metadata?: { httpStatusCode?: number } };
  return candidate.name === 'NotFound' || candidate.name === 'NoSuchKey' || candidate.$metadata?.httpStatusCode === 404;
};

/** S3-compatible adapter used with a private MinIO bucket. Object keys, never signed URLs, are persisted. */
export class MinioStorage implements ObjectStorage {
  private readonly client: S3Client;

  public constructor(private readonly config: StorageConfig) {
    this.client = new S3Client({
      endpoint: config.endpoint,
      region: config.region,
      forcePathStyle: config.forcePathStyle ?? true,
      credentials: {
        accessKeyId: config.accessKeyId,
        secretAccessKey: config.secretAccessKey,
      },
      requestHandler: {
        requestTimeout: config.requestTimeoutMs,
      },
    });
  }

  public async createPutUrl(input: { key: string; contentType: string; expiresIn?: number }): Promise<string> {
    return getSignedUrl(
      this.client,
      new PutObjectCommand({ Bucket: this.config.bucket, Key: input.key, ContentType: input.contentType }),
      { expiresIn: input.expiresIn ?? this.config.signedUrlTtlSeconds },
    );
  }

  public async createGetUrl(input: { key: string; expiresIn?: number }): Promise<string> {
    return getSignedUrl(
      this.client,
      new GetObjectCommand({ Bucket: this.config.bucket, Key: input.key }),
      { expiresIn: input.expiresIn ?? this.config.signedUrlTtlSeconds },
    );
  }

  public async headObject(key: string): Promise<StoredObject | null> {
    try {
      return toStoredObject(await this.client.send(new HeadObjectCommand({ Bucket: this.config.bucket, Key: key })));
    } catch (error) {
      if (isMissingObjectError(error)) return null;
      throw error;
    }
  }

  public async deleteObject(key: string): Promise<void> {
    await this.client.send(new DeleteObjectCommand({ Bucket: this.config.bucket, Key: key }));
  }

  public async checkBucket(): Promise<void> {
    await this.client.send(new HeadBucketCommand({ Bucket: this.config.bucket }));
  }
}
