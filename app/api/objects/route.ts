import { ListObjectsV2Command, S3Client } from "@aws-sdk/client-s3";
import { NextRequest, NextResponse } from "next/server";

const client = new S3Client({
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY!,
    secretAccessKey: process.env.AWS_SECRET_KEY!,
  },
  region: "us-east-1",
});

export async function GET(request: NextRequest) {
  const prefix = request.nextUrl.searchParams.get("prefix") ?? undefined;
  const command = new ListObjectsV2Command({
    Bucket: "s3-ui-bucket-1",
    Prefix: prefix,
    Delimiter: "/",
  });
  const result = await client.send(command);
  console.log("Result:", result);

  const rootFiles = result.Contents?.map((item) => ({
    Key: item.Key,
    LastModified: item.LastModified,
    Size: item.Size,
  }));

  const rootFolders = result.CommonPrefixes?.map((item) => ({
    Prefix: item.Prefix,
  }));
  return NextResponse.json({ files: rootFiles, folders: rootFolders });
}
