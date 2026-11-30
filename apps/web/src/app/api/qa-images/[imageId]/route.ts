import { qaImageResponse } from "@/lib/http/qaImageRoute";

export const runtime = "nodejs";

export async function GET(request: Request, { params }: { params: Promise<{ imageId: string }> }) {
  const { imageId } = await params;
  return qaImageResponse(request, imageId);
}
